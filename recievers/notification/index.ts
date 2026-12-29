import express from "express";
import { getRandom } from "../utils/get-random";

const app = express();
app.use(express.json());

app.post("/api/notification", async (req, res) => {
  const { payload } = req.body;

  const random = getRandom();

  // if (random < 2) {
  //   return res.status(400).json({
  //     message: "Error was thrown",
  //   });
  // }

  // return res.status(500)
  // await new Promise((res, rej) => setTimeout(res, 15000));
  await new Promise((res, rej) => setTimeout(res, 1500));

  console.log("notification updated");

  res.status(200).json({
    message: "notification updated",
    status: 200,
  });
});

app.listen(3003, () => {
  console.log("Notification service running on port 3003");
});
