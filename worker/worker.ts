import process from "process";
import redis from "../src/infrastructure/redis/redis-client";
import { scheduleRetry } from "../src/modules/deliveries/deliveries.repository";
import {
  moveToDeadLetterQueue,
  updateAttempt,
  waitForNextDelivery,
} from "../src/modules/deliveries/deliveries.services";
import { ServiceError } from "../src/utils/service-error";
import { acknowledgeDelivery, processJob } from "./deliveryFunctions";
import {
  removeHeartbeat,
  updateHeartBeat,
} from "../src/modules/workers/workers-services";

async function sleep(ms: number) {
  await new Promise((resolve, reject) => setTimeout(resolve, ms * 1000));
}
const name = `WORKER:[${process.pid}]`;

async function gracefulShutdown() {
  console.log(name + "shutting down");

  try {
    await removeHeartbeat(name);

    console.log(`WORKER[${name}] heartbeat removed`);
  } catch (error) {
    console.error("Heartbeat removal failed:", error);
  } finally {
    process.exit(0);
  }
}
// delete all the workers heartbeat from redis

process.on("SIGINT", gracefulShutdown);
process.on("SIGTERM", gracefulShutdown);

async function startWorker() {
  console.log(`${name}  starting execution`);

  setInterval(() => {
    updateHeartBeat(name);
    console.log("heartbeat updated");
  }, 3000);

  while (true) {
    try {
      if (!redis.isReady) {
        console.log(`${name} Redis not ready`);
        await sleep(2000);
        continue;
      }

      // console.log("worker running");
      const deliveryId = await waitForNextDelivery();
      if (!deliveryId) continue;
      // update the attempt and get Delivery Data
      const data = await updateAttempt(deliveryId);

      // get the delivery id

      // send it for processing

      try {
        await processJob(data);

        // acknowledge it and remove from processing
        await acknowledgeDelivery(deliveryId);
        // console.log("Acknowledged:", deliveryId);

        console.log(`${name} Finished delivery ${deliveryId}`);
      } catch (error) {
        if (error instanceof ServiceError || error?.name === "TimeoutError") {
          // console.log("retry called");

          if (data.attempts < 3) {
            await scheduleRetry(deliveryId);
            console.log(`${name} Retry: ${deliveryId}`);
          } else {
            // Add to dead letter queue
            await moveToDeadLetterQueue(deliveryId);
            console.log(`${name} DLQ: ${deliveryId}`);
          }
        } else {
          throw error;
        }
      }
    } catch (error) {
      {
        console.error(`${name} Error:`, error);
        await sleep(2);
      }
    }
  }
}

startWorker();
