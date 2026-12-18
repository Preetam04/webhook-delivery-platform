import { prisma } from "../../infrastructure/prisma/prisma-client";
import { AppError } from "../../utils/app-error";

async function createSubscription(endpointId: string, eventType: string) {
  const endpointExists = await prisma.endpoint.findFirst({
    where: {
      id: endpointId,
    },
  });

  if (!endpointExists) {
    throw new AppError("Endpoint doesn't exists", 404);
  }

  const subscriptionExists = await prisma.subscription.findFirst({
    where: {
      endpointId: endpointId,
      eventType: eventType,
    },
  });

  if (subscriptionExists) {
    throw new AppError("Subscription already exists", 400);
  }

  const subscription = await prisma.subscription.create({
    data: {
      eventType: eventType,
      endpointId: endpointExists.id,
    },
  });

  return subscription;
}

async function getAllSubscriptions() {
  const subscriptions = await prisma.subscription.findMany();

  return subscriptions;
}

async function getSubscriptionsByEvent(eventType: string) {
  const subscriptions = await prisma.subscription.findMany({
    where: {
      eventType,
    },
  });

  return subscriptions;
}

export { createSubscription, getAllSubscriptions, getSubscriptionsByEvent };
