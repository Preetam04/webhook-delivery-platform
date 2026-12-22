import {
  updateAttempt,
  waitForNextDelivery,
} from "../src/modules/deliveries/deliveries.services";
import { acknowledgeDelivery, processJob } from "./deliveryFunctions";

// async function worker() {
// }
while (true) {
  // get the delivery id
  const deliveryId = await waitForNextDelivery();
  if (!deliveryId) continue;

  // update the attempt and get Delivery Data
  const data = await updateAttempt(deliveryId);

  // send it for processing

  await processJob(data);

  // acknowledge it and remove from processing
  await acknowledgeDelivery(deliveryId);
  console.log("Acknowledged:", deliveryId);
}

// worker();
