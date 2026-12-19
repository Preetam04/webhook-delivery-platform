import {
  updateAttempt,
  waitForNextDelivery,
} from "../src/modules/deliveries/deliveries.services";
import { processJob } from "./processDelivery";

async function worker() {
  while (true) {
    // get the delivery id
    const deliveryId = await waitForNextDelivery();
    if (deliveryId === null) throw Error("Delivery Id can't be null");

    // update the attempt and get Delivery Data
    const data = await updateAttempt(deliveryId);

    // send it for processing

    await processJob(data);

    // acknowledge it and remove from processing
    // const event =
  }
}

worker();
