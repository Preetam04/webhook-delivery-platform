import {
  updateAttempt,
  waitForNextDelivery,
} from "./src/modules/deliveries/deliveries.services";
import { getSubscriptionsByEvent } from "./src/modules/subscriptions/subscription.service";
import { processJob } from "./worker/deliveryFunctions";

// const data = await getSubscriptionsByEvent("payment.failed");
async function temp() {
  const deliveryId = await waitForNextDelivery();

  console.log(deliveryId);

  if (deliveryId === null) {
    console.log(" No deliveries pending");
    return;
  }
  const data = await updateAttempt(deliveryId);

  // console.log(data);
  processJob(data);
}

temp();
