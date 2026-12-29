import { prisma } from "./src/infrastructure/prisma/prisma-client";
import {
  updateAttempt,
  waitForNextDelivery,
} from "./src/modules/deliveries/deliveries.services";
import { getSubscriptionsByEvent } from "./src/modules/subscriptions/subscription.service";
import { processJob } from "./worker/deliveryFunctions";

// const data = await getSubscriptionsByEvent("payment.failed");
// async function temp() {
//   const data = await fetch("http://localhost:3001/api/analytics", {
//     method: "POST",
//     headers: {
//       "Content-Type": "application/json",
//     },
//     body: JSON.stringify({
//       payload: "Some Payload",
//     }),
//   });

//   console.log(data);
// }

// temp();

// console.log(Math.pow(2, 3) * 1000);

// // console.log("delay: " + (Date.now() + Math.pow(2, 3) * 1000));

// import cluster from "cluster";

// if (cluster.isPrimary) {
//   for (let i = 0; i < 3; i++) {
//     cluster.fork();
//   }
// } else {
//   console.log("worker: " + process.pid);
// }

// processExpiredLease();

// const delay = Math.pow(2, 3) * 1000;
// const retryAt = new Date(Date.now() + delay);

// console.log(retryAt.getTime());
