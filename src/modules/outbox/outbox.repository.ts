import type { Outbox } from "../../../generated/prisma/client";
import { prisma } from "../../infrastructure/prisma/prisma-client";
import redis from "../../infrastructure/redis/redis-client";
import { WAITING_QUEUE } from "../../utils/queue-names";

export class OutboxRepository {
  async addEntry(deliveryId: string, eventType: string) {
    await prisma.outbox.create({
      data: {
        deliveryId: deliveryId,
        eventType: eventType,
      },
    });
  }

  async fetchUnpublishedOutboxRecord() {
    const records = await prisma.outbox.findMany({
      where: {
        published: false,
      },
    });

    return records;
  }

  async publishOutboxRecordsToQueue(records: Outbox[]) {
    for (const record of records) {
      const added = await redis.rPush(WAITING_QUEUE, record.deliveryId);

      if (added < 1) {
        throw Error("Record not added");
      }

      await prisma.outbox.update({
        where: {
          id: record.id,
        },
        data: {
          published: true,
        },
      });

      console.log("Record added");
    }
  }
}
