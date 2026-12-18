import { getSubscriptionsByEvent } from "./src/modules/subscriptions/subscription.service";

const data = await getSubscriptionsByEvent("payment.failed");

console.log(data);
