import express from "express";
import { getRandom } from "../utils/get-random";

const app = express();

app.use(express.json());

app.post("/api/inventory", async (req, res) => {
  const { payload } = req.body;
  const random = getRandom();

  if (random < 2) {
    return res.status(400).json({
      message: "Error was thrown",
    });
  }

  // await new Promise((res, rej) => setTimeout(res, 150000));
  await new Promise((res, rej) => setTimeout(res, 1500));

  console.log("inventory updated");

  res.status(200).json({
    message: "inventory updated",
    status: 200,
  });
});

app.listen(3002, () => {
  console.log("Inventory service running on port 3002");
});
