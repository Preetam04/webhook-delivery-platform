import redis from "../src/infrastructure/redis/redis-client";
import { scheduleRetry } from "../src/modules/deliveries/deliveries.repository";
import {
  moveToDeadLetterQueue,
  updateAttempt,
  waitForNextDelivery,
} from "../src/modules/deliveries/deliveries.services";
import { ServiceError } from "../src/utils/service-error";
import { acknowledgeDelivery, processJob } from "./deliveryFunctions";

async function worker() {
  while (true) {
    if (!redis.isReady) {
      continue;
    }
    const deliveryId = await waitForNextDelivery();
    if (!deliveryId) continue;
    // update the attempt and get Delivery Data
    const data = await updateAttempt(deliveryId);

    try {
      // get the delivery id

      // send it for processing

      await processJob(data);

      // acknowledge it and remove from processing
      await acknowledgeDelivery(deliveryId);
      // console.log("Acknowledged:", deliveryId);
    } catch (error) {
      if (error instanceof ServiceError || error?.name === "TimeoutError") {
        // console.log("retry called");

        if (data.attempts < 3) {
          scheduleRetry(deliveryId);
          console.log("retry called: " + deliveryId);
        } else {
          // Add to dead letter queue
          moveToDeadLetterQueue(deliveryId);
          console.log("dlq called");
        }
      } else {
        console.log(error);
      }
    }
  }
}

worker();
