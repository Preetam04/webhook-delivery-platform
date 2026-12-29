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

async function waitForNextDelivery(workerId: string) {
  const delivery = await DeliveriesRepository.waitForNextDelivery(workerId);

  return delivery;
}

async function removeProcessingDelivery(deliveryId: string) {
  if (deliveryId.trim().length === 0) return;
  await DeliveriesRepository.removeProcessingDelivery(deliveryId);
}

async function updateAttempt(deliveryId: string, fencingToken: number) {
  const data = await DeliveriesRepository.updateAttempt(
    deliveryId,
    fencingToken,
  );
  return data;
}

async function updateStatus(
  deliveryId: string,
  status: Status,
  fencingToken: number,
) {
  await DeliveriesRepository.updateStatus(deliveryId, status, fencingToken);
}

async function scheduleRetry(deliveryId: string, fencingToken: number) {
  await DeliveriesRepository.scheduleRetry(deliveryId, fencingToken);
}

async function moveToDeadLetterQueue(deliveryId: string, fencingToken: number) {
  await DeliveriesRepository.moveToDeadLetterQueue(deliveryId, fencingToken);
}

async function processDueRetries() {
  await DeliveriesRepository.processDueRetries();
}

async function acknowledgeDelivery(workerId: string, deliveryId: string) {
  const acknowleged = await DeliveriesRepository.acknowledgeDelivery(
    workerId,
    deliveryId,
  );

  if (acknowleged === 0) {
    console.log("Lease lost. Cannot acknowledge delivery.");
  }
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
