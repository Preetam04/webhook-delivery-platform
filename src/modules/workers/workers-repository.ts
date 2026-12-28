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
      const delivery = await prisma.delivery.findFirst({
        where: {
          id: deliveryId,
        },
      });

      // if (!delivery) {
      //   await redis.lRem(PROCESSING_QUEUE, 1, deliveryId);
      //   await redis.zRem(DELIVERY_LEASES, deliveryId);
      //   await redis.hDel(DELIVERY_LEASES_OWNERS, deliveryId);

      //   continue;
      // }

      if (delivery !== null && delivery?.status !== "COMPLETED") {
        if (delivery?.attempts < 3) {
          await prisma.delivery.update({
            where: {
              id: deliveryId,
            },
            data: {
              status: "PENDING",
            },
          });

          await redis.rPush(WAITING_QUEUE, deliveryId);
        } else {
          await prisma.delivery.update({
            where: {
              id: deliveryId,
            },
            data: {
              status: "FAILED",
            },
          });
          await redis.rPush(DEAD_LETTER_QUEUE, deliveryId);
        }
      }

      await redis.lRem(PROCESSING_QUEUE, 1, deliveryId);
      await redis.zRem(DELIVERY_LEASES, deliveryId);
      await redis.hDel(DELIVERY_LEASES_OWNERS, deliveryId);
    }
  }
}
