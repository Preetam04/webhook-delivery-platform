import type { JsonValue } from "@prisma/client/runtime/client";
import type { Delivery, Endpoint, Event } from "../generated/prisma/client";
import type { Status } from "../generated/prisma/enums";
import {
  getDeliveryData,
  removeProcessingDelivery,
  updateStatus,
} from "../src/modules/deliveries/deliveries.services";
import { WorkerError } from "../src/utils/worker-error";

export type Job = {
  event: Event;
  endpoint: Endpoint;
} & Delivery;

export async function processJob(data: Job) {
  // console.log(data);

  const event = data.event;
  const endpoint = data.endpoint;

  const response = await fetch(endpoint.url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      event: data.event.event,
      payload: event.payload,
    }),
  });

  if (!response.ok) {
    throw new WorkerError("Request was not successfull");
  }

  await updateStatus(data.id, "COMPLETED");
}

export async function acknowledgeDelivery(deliveryId: string) {
  const removed = await removeProcessingDelivery(deliveryId);

  console.log(removed);
}
