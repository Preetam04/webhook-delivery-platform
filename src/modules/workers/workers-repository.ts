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
    let leaseScript = `
      local time = redis.call("TIME")

      local currentTime = (tonumber(time[1]) * 1000) + math.floor(tonumber(time[2]) / 1000)

      local leases = redis.call("ZRANGEBYSCORE", KEYS[1], "-inf", currentTime)  

      local claimed = {}

      for _, deliveryId in ipairs(leases) do
        local res = redis.call("ZREM", KEYS[1], deliveryId)

        if res == 1 then
          redis.call("HDEL", KEYS[2], deliveryId)
          table.insert(claimed, deliveryId)
        end
      end

      return claimed
    `;

    const expiredLeases = await redis.sendCommand([
      "EVAL",
      leaseScript,
      "2",
      DELIVERY_LEASES,
      DELIVERY_LEASES_OWNERS,
    ]);

    if (!Array.isArray(expiredLeases)) return;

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

      await redis.lRem(PROCESSING_QUEUE, 1, deliveryId);
    }
  }
}
