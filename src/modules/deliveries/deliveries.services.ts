import type {
  Delivery,
  Endpoint,
  Status,
} from "../../../generated/prisma/client";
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

async function getDeliveryData(deliveryId: string) {
  if (deliveryId.trim().length === 0) return;

  const delivery = await DeliveriesRepository.getDeliveryData(deliveryId);

  return delivery;
}

async function waitForNextDelivery() {
  const delivery = await DeliveriesRepository.waitForNextDelivery();

  return delivery;
}

async function removeProcessingDelivery(deliveryId: string) {
  if (deliveryId.trim().length === 0) return;
  await DeliveriesRepository.removeProcessingDelivery(deliveryId);
}

async function updateAttempt(deliveryId: string) {
  const data = await DeliveriesRepository.updateAttempt(deliveryId);
  return data;
}

async function updateStatus(deliveryId: string, status: Status) {
  await DeliveriesRepository.updateStatus(deliveryId, status);
}

async function scheduleRetry(deliveryId: string) {
  await DeliveriesRepository.scheduleRetry(deliveryId);
}

async function moveToDeadLetterQueue(deliveryId: string) {
  await DeliveriesRepository.moveToDeadLetterQueue(deliveryId);
}

async function processDueRetries() {
  await DeliveriesRepository.processDueRetries();
}

async function acknowledgeDelivery(deliveryId: string) {
  await DeliveriesRepository.acknowledgeDelivery(deliveryId);
}

export {
  createDeliveries,
  waitForNextDelivery,
  updateAttempt,
  updateStatus,
  getDeliveryData,
  removeProcessingDelivery,
  scheduleRetry,
  moveToDeadLetterQueue,
  processDueRetries,
  acknowledgeDelivery,
};
