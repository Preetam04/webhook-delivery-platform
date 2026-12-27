import type { Status } from "../../../generated/prisma/client";
import { prisma } from "../../infrastructure/prisma/prisma-client";
import redis from "../../infrastructure/redis/redis-client";
import { AppError } from "../../utils/app-error";
import {
  DEAD_LETTER_QUEUE,
  PROCESSING_QUEUE,
  RETRY_QUEUE,
  WAITING_QUEUE,
} from "../../utils/queue-names";

async function createDeliveries(eventId: string, endpoints: string[]) {
  const eventExists = await prisma.event.findUnique({
    where: {
      id: eventId,
    },
  });

  if (!eventExists) {
    throw new AppError("Event does not exists", 400);
  }

  const deliveries = await prisma.delivery.createManyAndReturn({
    data: endpoints.map((endpoint) => ({
      eventId,
      endpointId: endpoint,
    })),
    select: {
      id: true,
    },
  });

  return deliveries;
}

async function waitForNextDelivery() {
  const deliveryId = await redis.blMove(
    WAITING_QUEUE,
    PROCESSING_QUEUE,
    "LEFT",
    "RIGHT",
    10,
  );

  if (!deliveryId) return null;

  await prisma.delivery.update({
    where: {
      id: deliveryId,
    },
    data: {
      status: "IN_PROGRESS",
    },
  });

  return deliveryId;
}

async function updateAttempt(deliveryId: string) {
  const data = await prisma.delivery.update({
    where: {
      id: deliveryId,
    },
    data: {
      attempts: {
        increment: 1,
      },
    },
    include: {
      endpoint: true,
      event: true,
    },
  });

  return data;
}

async function updateStatus(deliveryId: string, status: Status) {
  // await DeliveriesRepository.updateStatus(deliveryId, status)
  const data = await prisma.delivery.update({
    where: {
      id: deliveryId,
    },
    data: {
      status: status,
    },
  });
}

async function getDeliveryData(deliveryId: string) {
  const delivery = await prisma.delivery.findUnique({
    where: {
      id: deliveryId,
    },
  });

  return delivery;
}

async function removeProcessingDelivery(deliveryId: string) {
  const delivery = await getDeliveryData(deliveryId);
  if (delivery?.status !== "COMPLETED") {
    console.log("Delivery not completed");
    return;
  }

  const removed = await redis.lRem(PROCESSING_QUEUE, 1, deliveryId);

  // console.log(removed);

  // console.log(`process ${deliveryId} removed`);

  return removed;
}

async function scheduleRetry(deliveryId: string) {
  const delivery = await prisma.delivery.update({
    where: {
      id: deliveryId,
    },
    data: {
      status: "PENDING",
    },
  });

  await redis.lRem(PROCESSING_QUEUE, 1, deliveryId);
  // await redis.rPush(WAITING_QUEUE, deliveryId);

  const delay = Math.pow(2, delivery.attempts) * 1000;
  const retryAt = Date.now() + delay;

  await redis.zAdd(RETRY_QUEUE, { score: retryAt, value: deliveryId });

  // implement exponential backoff
}

async function moveToDeadLetterQueue(deliveryId: string) {
  await prisma.delivery.update({
    where: {
      id: deliveryId,
    },
    data: {
      status: "FAILED",
    },
  });

  await redis.lRem(PROCESSING_QUEUE, 1, deliveryId);
  await redis.rPush(DEAD_LETTER_QUEUE, deliveryId);
}

async function processDueRetries() {
  let script = `
    local time = redis.call("TIME")

    local currentTime =
        (tonumber(time[1]) * 1000) +
        math.floor(tonumber(time[2]) / 1000)

    local deliveries = redis.call(
        "ZRANGEBYSCORE",
        KEYS[1],
        "-inf",
        currentTime
    )

    if #deliveries == 0 then
        return 0
    end
    

    for _, deliveryId in ipairs(deliveries) do
        local removed = redis.call("ZREM", KEYS[1], deliveryId)

        if removed == 1 then
            redis.call("RPUSH", KEYS[2], deliveryId)
        end
    end

    return #deliveries
  `;

  await redis.sendCommand(["EVAL", script, "2", RETRY_QUEUE, WAITING_QUEUE]);

  // const dueDeliveries = await redis.zRangeWithScores(
  //   RETRY_QUEUE,
  //   0,
  //   Date.now(),
  // );

  // for (const delivery of dueDeliveries) {
  //   await redis.zRem(RETRY_QUEUE, delivery.value);
  //   await redis.rPush(WAITING_QUEUE, delivery.value);
  //   // console.log("entry added");
  // }
}

async function acknowledgeDelivery(deliveryId: string) {
  const script = `
   redis.call("LREM", KEYS[1], 1, ARGV[1])
   redis.call("ZREM", KEYS[2], ARGV[1]) 
   redis.call("HDEL", KEYS[3], ARGV[1]) 
  `;

  await redis.sendCommand([
    "EVAL",
    script,
    "3",
    PROCESSING_QUEUE,
    "delivery:leases",
    "delivery:leases:owners",
    deliveryId,
  ]);
}

export {
  createDeliveries,
  updateAttempt,
  updateStatus,
  waitForNextDelivery,
  getDeliveryData,
  removeProcessingDelivery,
  scheduleRetry,
  moveToDeadLetterQueue,
  processDueRetries,
  acknowledgeDelivery,
};
