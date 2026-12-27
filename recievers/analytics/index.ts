import express from "express";
import { getRandom } from "../utils/get-random";

const app = express();

app.use(express.json());

app.post("/api/analytics", async (req, res) => {
  const { payload } = req.body;

  const random = getRandom();

  if (random < 2) {
    return res.status(400).json({
      message: "Error was thrown",
    });
  }

  // await new Promise((res, rej) => setTimeout(res, 15000));
  await new Promise((res, rej) => setTimeout(res, 1500));

  console.log("Analytics updated");

  res.status(200).json({
    message: "Analytics updated",
    status: 200,
  });
});

app.listen(3001, () => {
  console.log("Analytics service running on port 3001");
});
