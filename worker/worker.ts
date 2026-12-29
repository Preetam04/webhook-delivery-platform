import process from "process";
import redis from "../src/infrastructure/redis/redis-client";
import { scheduleRetry } from "../src/modules/deliveries/deliveries.repository";
import {
  moveToDeadLetterQueue,
  updateAttempt,
  waitForNextDelivery,
  acknowledgeDelivery,
} from "../src/modules/deliveries/deliveries.services";
import { ServiceError } from "../src/utils/service-error";
import { processJob } from "./deliveryFunctions";
import {
  createLease,
  updateLease,
} from "../src/modules/workers/workers-services";

async function sleep(ms: number) {
  await new Promise((resolve, reject) => setTimeout(resolve, ms * 1000));
}
const workerId = `WORKER:[${process.pid}]`;

async function gracefulShutdown() {
  console.log(workerId + "shutting down");

  try {
    console.log(`WORKER[${workerId}] heartbeat removed`);
  } catch (error) {
    console.error("Heartbeat removal failed:", error);
  } finally {
    process.exit(0);
  }
}

async function startWorker() {
  console.log(`${workerId}  starting execution`);

  while (true) {
    try {
      if (!redis.isReady) {
        console.log(`${workerId} Redis not ready`);
        await sleep(2000);
        continue;
      }

      // console.log("worker running");
      const delivery = await waitForNextDelivery(workerId);
      if (!delivery) continue;

      const { deliveryId, fencingToken } = delivery;

      if (!deliveryId || !fencingToken) continue;

      // update the attempt and get Delivery Data
      const data = await updateAttempt(deliveryId, fencingToken);

      let leaseInterval: ReturnType<typeof setInterval> | null = null;

      try {
        leaseInterval = setInterval(() => {
          updateLease(workerId, deliveryId);
        }, 10000);

        await processJob(data, fencingToken);

        // acknowledge it and remove from processing
        await acknowledgeDelivery(workerId, deliveryId);
        // console.log("Acknowledged:", deliveryId);

        console.log(`${workerId} Finished delivery ${deliveryId}`);
      } catch (error) {
        if (error instanceof ServiceError || error?.name === "TimeoutError") {
          // console.log("retry called");

          if (data.attempts < 3) {
            await scheduleRetry(deliveryId, fencingToken);
            console.log(`${workerId} Retry: ${deliveryId}`);
          } else {
            // Add to dead letter queue
            await moveToDeadLetterQueue(deliveryId, fencingToken);
            console.log(`${workerId} DLQ: ${deliveryId}`);
          }
        } else {
          throw error;
        }
      } finally {
        if (leaseInterval !== null) clearInterval(leaseInterval);
      }
    } catch (error) {
      {
        console.error(`${workerId} Error:`, error);
        await sleep(2);
      }
    }
  }
}

startWorker();
