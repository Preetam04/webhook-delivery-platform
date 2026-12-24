import { processDueRetries } from "../src/modules/deliveries/deliveries.services";

setInterval(async () => {
  await processDueRetries();
}, 1000);
