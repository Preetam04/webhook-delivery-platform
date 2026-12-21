import type { JsonValue } from "@prisma/client/runtime/client";
import type { Delivery, Endpoint, Event } from "../generated/prisma/client";
import type { Status } from "../generated/prisma/enums";
import { updateStatus } from "../src/modules/deliveries/deliveries.services";
import { WorkerError } from "../src/utils/worker-error";

export type Job = {
  event: Event;
  endpoint: Endpoint;
} & Delivery;

export async function processJob(data: Job) {
  // console.log(data);

  try {
    const event = data.event;
    const endpoint = data.endpoint;

    const response = await fetch(endpoint.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ payload: event.payload }),
    });

    await updateStatus(data.id, "COMPLETED");
  } catch (error) {
    throw new WorkerError("Worker Error");
  }
}
