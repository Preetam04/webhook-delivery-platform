import { waitForNextDelivery } from "./src/modules/deliveries/deliveries.services";
import { getSubscriptionsByEvent } from "./src/modules/subscriptions/subscription.service";

// const data = await getSubscriptionsByEvent("payment.failed");
const data = await waitForNextDelivery();

console.log(data);
