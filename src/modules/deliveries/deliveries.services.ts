import type { Endpoint, Status } from "../../../generated/prisma/client";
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

async function waitForNextDelivery() {
  const delivery = await DeliveriesRepository.waitForNextDelivery();

  return delivery;
}

async function updateAttempt(deliveryId: string) {
  const data = await DeliveriesRepository.updateAttempt(deliveryId);
  return data;
}

async function updateStatus(deliveryId: string, status: Status) {
  await DeliveriesRepository.updateStatus(deliveryId, status);
}

export { createDeliveries, waitForNextDelivery, updateAttempt, updateStatus };
