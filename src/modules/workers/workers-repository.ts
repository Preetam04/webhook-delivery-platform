import redis from "../../infrastructure/redis/redis-client";

export class WorkerRepository {
  async createLease(workerId: string, deliveryId: string) {
    const lease = Date.now() + 20000;
    await redis.zAdd("delivery:leases", {
      score: lease,
      value: deliveryId,
    });

    await redis.hSet("delivery:leases:owners", {
      deliveryId,
      workerId,
    });
  }
}
