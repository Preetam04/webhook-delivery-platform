import { createClient } from "redis";
import { REDIS_URL } from "../../env";

const redis = createClient({
  url: REDIS_URL,
  socket: {
    reconnectStrategy(retries, cause) {
      console.log(retries);

      return Math.min(retries * 1000, 5000);
    },
  },
});

redis.on("error", (err) => {
  console.error("Redis error:", err.message);
});

redis.on("reconnecting", () => {
  console.log("Redis reconnecting...");
});

redis.on("ready", () => {
  console.log("Redis ready");
});

await redis.connect().catch((err) => {
  console.log(err);

  console.log("Something went wrong");
});

export default redis;
