import type { Endpoint } from "../../../generated/prisma/client";
import { prisma } from "../../infrastructure/prisma/prisma-client";
import { AppError } from "../../utils/app-error";

async function createDeliveries(eventId: string, endpoints: string[]) {
  const eventExists = await prisma.event.findUnique({
    where: {
      id: eventId,
    },
  });

  if (!eventExists) {
    throw new AppError("Event does not exists", 400);
  }

  const deliveries = await prisma.delivery.createMany({
    data: endpoints.map((endpoint) => ({
      eventId,
      endpointId: endpoint,
    })),
  });

  return deliveries;
}

export { createDeliveries };
