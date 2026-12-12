import { Prisma, type Event } from "../../../generated/prisma/client";
import { prisma } from "../../infrastructure/prisma/prisma-client";
import { AppError } from "../../utils/app-error";

async function registerEvent(
  type: string,
  payload: Prisma.InputJsonValue,
): Promise<Event> {
  const event = await prisma.event.create({
    data: {
      event: type,
      payload,
    },
  });

  if (!event) {
    throw new AppError("Error Creating a Event", 400);
  }

  return event;
}

export { registerEvent };
