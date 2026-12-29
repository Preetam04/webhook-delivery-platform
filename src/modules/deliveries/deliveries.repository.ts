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
import { createLease } from "../workers/workers-services";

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
    include: {
      event: true,
    },
  });

  return deliveries;
}

async function waitForNextDelivery(workerId: string) {
  const deliveryId = await redis.blMove(
    WAITING_QUEUE,
    PROCESSING_QUEUE,
    "LEFT",
    "RIGHT",
    10,
  );

  if (!deliveryId) return null;

  const delivery = await prisma.delivery.findUnique({
    where: {
      id: deliveryId,
    },
  });

  if (
    !delivery ||
    delivery?.status === "COMPLETED" ||
    delivery?.status === "FAILED" ||
    delivery?.status === "IN_PROGRESS"
  ) {
    await redis.lRem(PROCESSING_QUEUE, 1, deliveryId);

    return null;
  }

  const claimed = await prisma.delivery.updateMany({
    where: {
      id: deliveryId,
      status: "PENDING",
    },
    data: {
      status: "IN_PROGRESS",
      fencingToken: {
        increment: 1,
      },
    },
  });

  if (claimed.count === 0) {
    await redis.lRem(PROCESSING_QUEUE, 1, deliveryId);
    return null;
  }

  const claimedDelivery = await prisma.delivery.findUnique({
    where: {
      id: deliveryId,
    },
    select: {
      fencingToken: true,
    },
  });

  await createLease(workerId, deliveryId);

  return { deliveryId, fencingToken: claimedDelivery?.fencingToken };
}

async function updateAttempt(deliveryId: string, fencingToken: number) {
  const data = await prisma.delivery.update({
    where: {
      id: deliveryId,
      fencingToken,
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

async function updateStatus(
  deliveryId: string,
  status: Status,
  fencingToken: number,
) {
  // await DeliveriesRepository.updateStatus(deliveryId, status)
  const data = await prisma.delivery.updateMany({
    where: {
      id: deliveryId,
      fencingToken,
      status: "IN_PROGRESS",
    },
    data: {
      status: status,
    },
  });

  if (data.count === 0) {
    throw Error("Stale worker: fencing token rejected");
  }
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

async function scheduleRetry(deliveryId: string, fencingToken: number) {
  await prisma.$transaction(async (tx) => {
    const updated = await tx.delivery.updateMany({
      where: {
        id: deliveryId,
        fencingToken,
        status: "IN_PROGRESS",
      },
      data: {
        status: "PENDING",
      },
    });

    if (updated.count === 0) {
      throw Error("Stale worker: retry rejected");
    }

    // await redis.rPush(WAITING_QUEUE, deliveryId);

    const delivery = await tx.delivery.findUnique({
      where: {
        id: deliveryId,
        fencingToken,
      },
    });

    if (!delivery) {
      throw Error("[Schedule Retry]: Delivery not valid");
    }

    const delay = Math.pow(2, delivery.attempts) * 1000;
    const retryAt = new Date(Date.now() + delay);

    const outboxEntry = await tx.outbox.create({
      data: {
        deliveryId: delivery.id,
        type: "DELIVERY_RETRY",
        availableAt: retryAt,
      },
    });

    // add to outbox
  });

  // implement exponential backoff
}

async function moveToDeadLetterQueue(deliveryId: string, fencingToken: number) {
  await prisma.$transaction(async (tx) => {
    const updated = await tx.delivery.updateMany({
      where: {
        id: deliveryId,
        status: "IN_PROGRESS",
        fencingToken,
      },
      data: {
        status: "FAILED",
      },
    });

    if (updated.count === 0) {
      throw Error("Delivery could not be marked as failed");
    }

    await tx.outbox.create({
      data: {
        deliveryId,
        type: "DELIVERY_FAILED",
      },
    });
  });

  await redis.lRem(PROCESSING_QUEUE, 1, deliveryId);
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

async function acknowledgeDelivery(
  workerId: string,
  deliveryId: string,
): Promise<number> {
  const script = `
    local owner = redis.call("HGET", KEYS[3] ,ARGV[1])

    if owner ~= ARGV[2] then
      return 0
    end


   redis.call("LREM", KEYS[1], 1, ARGV[1])
   redis.call("ZREM", KEYS[2], ARGV[1]) 
   redis.call("HDEL", KEYS[3], ARGV[1]) 


   return 1
  `;

  const result = await redis.sendCommand([
    "EVAL",
    script,
    "3",
    PROCESSING_QUEUE,
    "delivery:leases",
    "delivery:leases:owners",
    deliveryId,
    workerId,
  ]);

  return Number(result);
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
