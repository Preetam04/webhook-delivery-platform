import { Prisma, type Event } from "../../../generated/prisma/client";
import { prisma } from "../../infrastructure/prisma/prisma-client";
import { AppError } from "../../utils/app-error";
import { createDeliveries } from "../deliveries/deliveries.services";
import { getSubscriptionsByEvent } from "../subscriptions/subscription.service";

async function registerEvent(
  type: string,
  payload: Prisma.InputJsonValue,
): Promise<Event> {
  const event = await prisma.$transaction(async (tx) => {
    const event = await tx.event.create({
      data: {
        event: type,
        payload,
      },
    });

    if (!event) {
      throw new AppError("Error Creating a Event", 400);
    }

    const eventSubscribedEndpoints = (
      await tx.subscription.findMany({
        where: {
          eventType: type,
        },
      })
    ).map((subsciption) => subsciption.endpointId);

    const deliveries = await tx.delivery.createManyAndReturn({
      data: eventSubscribedEndpoints.map((endpoint) => ({
        eventId: event.id,
        endpointId: endpoint,
      })),
    });

    await tx.outbox.createMany({
      data: deliveries.map((delivery) => ({
        eventType: event.event,
        deliveryId: delivery.id,
      })),
    });

    return event;
  });

  return event;
}

export { registerEvent };
