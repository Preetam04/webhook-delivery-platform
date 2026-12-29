import type { Outbox, OutboxType } from "../../../generated/prisma/client";
import { prisma } from "../../infrastructure/prisma/prisma-client";
import redis from "../../infrastructure/redis/redis-client";
import { RETRY_QUEUE, WAITING_QUEUE } from "../../utils/queue-names";

export class OutboxRepository {
  async addEntry(deliveryId: string, type: OutboxType) {
    await prisma.outbox.create({
      data: {
        deliveryId: deliveryId,
        type: type,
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
      if (record.type === "DELIVERY_READY") {
        const added = await redis.rPush(WAITING_QUEUE, record.deliveryId);
        if (added < 1) {
          throw Error("Record not added");
        }
      } else if (record.type === "DELIVERY_RETRY") {
        if (!record.availableAt) {
          throw Error("Retry record is missing availableAt");
        }
        await redis.zAdd(RETRY_QUEUE, {
          score: record.availableAt?.getTime(),
          value: record.deliveryId,
        });
      } else {
        throw Error(`Unsupported Outbox type: ${record.type}`);
      }

      await prisma.outbox.update({
        where: {
          id: record.id,
        },
        data: {
          published: true,
        },
      });
    }
  }
}
