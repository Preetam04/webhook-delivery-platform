import { processExpiredLease } from "../src/modules/workers/workers-services";

setInterval(() => {
  // getexpired lease
  // delete the lease
  // check if delivery complete or not
  // if no check is attempts exhausted
  // if yes move to DLQ
  // if no reshedule for retry
  // processExpiredLease

  processExpiredLease();
  console.log("recovery called");
}, 20000);
