import type { Event, Prisma } from "../../../generated/prisma/client";
import redis from "../../infrastructure/redis/redis-client";
import { AppError } from "../../utils/app-error";
import { eventTypes } from "../../utils/event-types";
import { WAITING_QUEUE } from "../../utils/queue-names";
import * as EventRepository from "./hooks.repository";

async function registerEvent(
  type: string,
  payload: Prisma.InputJsonValue,
): Promise<Event> {
  if (!eventTypes.includes(type)) {
    throw new AppError("Event Type Not Supported", 415);
  }

  const event: Event = await EventRepository.registerEvent(type, payload);

  await redis.rPush(WAITING_QUEUE, JSON.stringify(event));

  return event;
}

export { registerEvent };
