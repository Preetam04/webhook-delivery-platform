import { prisma } from "../../infrastructure/prisma/prisma-client";
import redis from "../../infrastructure/redis/redis-client";
import {
  DEAD_LETTER_QUEUE,
  DELIVERY_LEASES,
  DELIVERY_LEASES_OWNERS,
  PROCESSING_QUEUE,
  WAITING_QUEUE,
} from "../../utils/queue-names";
import { processDueRetries } from "../deliveries/deliveries.repository";

export class WorkerRepository {
  async createLease(workerId: string, deliveryId: string) {
    const lease = Date.now() + 20000;
    await redis.zAdd(DELIVERY_LEASES, {
      score: lease,
      value: deliveryId,
    });

    await redis.hSet(DELIVERY_LEASES_OWNERS, deliveryId, workerId);
  }

  async updateLease(workerId: string, deliveryId: string) {
    const owner = await redis.hGet(DELIVERY_LEASES_OWNERS, deliveryId);

    if (owner === null) return false;

    if (owner === workerId) {
      const newLease = Date.now() + 20000;

      await redis.zAdd(DELIVERY_LEASES, {
        score: newLease,
        value: deliveryId,
      });
    } else {
      return false;
    }
  }

  async processExpiredLease() {
    const expiredLeases = await redis.zRangeByScore(
      DELIVERY_LEASES,
      "-inf",
      Date.now(),
    );

    if (expiredLeases.length === 0) return;

    for (let deliveryId of expiredLeases) {
      await prisma.$transaction(async (tx) => {
        const delivery = await tx.delivery.findUnique({
          where: {
            id: deliveryId,
          },
        });

        if (!delivery || delivery.status === "COMPLETED") {
          return;
        }

        const isRetryable = delivery.attempts < 3;

        const update = await tx.delivery.updateMany({
          where: {
            id: delivery.id,
            status: "IN_PROGRESS",
          },
          data: {
            status: isRetryable ? "PENDING" : "FAILED",
          },
        });

        if (update.count === 0) return;

        const delay = Math.pow(2, delivery.attempts) * 1000;
        const retryAt = new Date(Date.now() + delay);
        await tx.outbox.create({
          data: {
            deliveryId: deliveryId,
            type: isRetryable ? "DELIVERY_RECOVERED" : "DELIVERY_FAILED",
            availableAt: retryAt,
          },
        });
      });
      const cleanupScript = `
        redis.call("ZREM", KEYS[1], ARGV[1])
        redis.call("HDEL", KEYS[2], ARGV[1])
        redis.call("LREM", KEYS[3], 1, ARGV[1])

        return 1
      `;

      await redis.sendCommand([
        "EVAL",
        cleanupScript,
        "3",
        DELIVERY_LEASES,
        DELIVERY_LEASES_OWNERS,
        PROCESSING_QUEUE,
        deliveryId,
      ]);
    }
  }
}
