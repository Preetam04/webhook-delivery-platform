import type { Endpoint } from "../../../generated/prisma/client";
import { prisma } from "../../infrastructure/prisma/prisma-client";
import redis from "../../infrastructure/redis/redis-client";
import { AppError } from "../../utils/app-error";
import { PROCESSING_QUEUE, WAITING_QUEUE } from "../../utils/queue-names";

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

export { createDeliveries, waitForNextDelivery, updateAttempt };
