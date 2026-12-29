import type { Outbox, OutboxType } from "../../../generated/prisma/client";
import { eventTypes } from "../../utils/event-types";
import { OutboxRepository } from "./outbox.repository";

const outboxRepository = new OutboxRepository();

async function addEntry(deliveryId: string, type: OutboxType) {
  if (deliveryId.trim().length === 0)
    throw Error("[Outbox Error]: Delivery Id can't be null");
  if (type.trim().length === 0)
    throw Error("[Outbox Error]: Event Type can't be null");

  await outboxRepository.addEntry(deliveryId, type);
}

async function getUnpublishedOutboxRecords() {
  const records = await outboxRepository.fetchUnpublishedOutboxRecord();

  return records;
}

export async function publishOutboxRecordsToQueue(records: Outbox[]) {
  await outboxRepository.publishOutboxRecordsToQueue(records);
}

async function startOutboxPublisher() {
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

export { addEntry, getUnpublishedOutboxRecords, startOutboxPublisher };
