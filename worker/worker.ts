import {
  retryEvent,
  updateAttempt,
  waitForNextDelivery,
} from "../src/modules/deliveries/deliveries.services";
import { acknowledgeDelivery, processJob } from "./deliveryFunctions";

async function worker() {
  while (true) {
    const deliveryId = await waitForNextDelivery();
    if (!deliveryId) continue;

    try {
      // get the delivery id

      // update the attempt and get Delivery Data
      const data = await updateAttempt(deliveryId);

      // send it for processing

      await processJob(data);

      // acknowledge it and remove from processing
      await acknowledgeDelivery(deliveryId);
      // console.log("Acknowledged:", deliveryId);
    } catch (error) {
      if (error?.name === "ServiceError") {
        retryEvent(deliveryId);
      } else {
        // Add to dead letter queue
      }
    }
  }
}

worker();
