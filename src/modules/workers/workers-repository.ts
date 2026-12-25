import redis from "../../infrastructure/redis/redis-client";

export class WorkerRepository {
  async updateWorkerHeartbeat(name: string) {
    await redis.hSet("workers:heartbeat", name, Date.now().toString());
  }

  async removeWorker(name: string) {
    console.log("heartbeat rmoved");
    await redis.hDel("workers:heartbeat", name);
  }
}
