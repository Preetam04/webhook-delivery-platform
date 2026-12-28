import type { Outbox } from "../../../generated/prisma/client";
import { eventTypes } from "../../utils/event-types";
import { OutboxRepository } from "./outbox.repository";

const outboxRepository = new OutboxRepository();

async function addEntry(deliveryId: string, eventType: string) {
  if (deliveryId.trim().length === 0)
    throw Error("[Outbox Error]: Delivery Id can't be null");
  if (eventType.trim().length === 0)
    throw Error("[Outbox Error]: Event Type can't be null");
  if (!eventTypes.includes(eventType))
    throw Error("[Outbox Error]: Event Type not valid");

  await outboxRepository.addEntry(deliveryId, eventType);
}

async function getUnpublishedOutboxRecords() {
  const records = await outboxRepository.fetchUnpublishedOutboxRecord();

  return records;
}

export async function publishOutboxRecordsToQueue(records: Outbox[]) {
  await outboxRepository.publishOutboxRecordsToQueue(records);
}

export async function startOutboxScheduler() {
  setInterval(async () => {
    try {
      const records = await getUnpublishedOutboxRecords();

      if (records.length === 0) return;

      await publishOutboxRecordsToQueue(records);
    } catch (error) {
      console.error("Outbox scheduler error:", error);
    }
  }, 1000);
}

export { addEntry, fetchUnpublishedOutboxRecord };
