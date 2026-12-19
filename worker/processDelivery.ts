import type { JsonValue } from "@prisma/client/runtime/client";
import type { Delivery, Endpoint } from "../generated/prisma/client";
import type { Status } from "../generated/prisma/enums";

export type Job = {
  event: {
    event: string;
    id: string;
    payload: JsonValue;
    createdAt: Date;
  };
  endpoint: {
    name: string;
    id: string;
    createdAt: Date;
    url: string;
  };
} & {
  id: string;
  createdAt: Date;
  endpointId: string;
  status: Status;
  eventId: string;
  attempts: number;
  updatedAt: Date;
};

export async function processJob(data: Job) {}
