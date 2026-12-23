import type { Status } from "../../../generated/prisma/client";
import { prisma } from "../../infrastructure/prisma/prisma-client";
import redis from "../../infrastructure/redis/redis-client";
import { AppError } from "../../utils/app-error";
import {
  DEAD_LETTER_QUEUE,
  PROCESSING_QUEUE,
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

async function retryEvent(deliveryId: string) {
  await prisma.delivery.update({
    where: {
      id: deliveryId,
    },
    data: {
      status: "PENDING",
    },
  });

  await redis.lRem(PROCESSING_QUEUE, 1, deliveryId);
  await redis.rPush(WAITING_QUEUE, deliveryId);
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

export {
  createDeliveries,
  updateAttempt,
  updateStatus,
  waitForNextDelivery,
  getDeliveryData,
  removeProcessingDelivery,
  retryEvent,
  moveToDeadLetterQueue,
};
