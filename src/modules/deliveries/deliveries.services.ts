import type { Endpoint } from "../../../generated/prisma/client";
import { AppError } from "../../utils/app-error";
import * as DeliveriesRepository from "./deliveries.repository";

async function createDeliveries(eventId: string, endpoints: string[]) {
  if (endpoints.length < 1) {
    throw new AppError("Event does not have any endpoint", 400);
  }

  const delieveries = await DeliveriesRepository.createDeliveries(
    eventId,
    endpoints,
  );

  return delieveries;
}

export { createDeliveries };
