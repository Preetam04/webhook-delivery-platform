import express from "express";

const app = express();
app.use(express.json());

app.post("/api/notification", async (req, res) => {
  const { payload } = req.body;

  await new Promise((res, rej) => setTimeout(res, 1500));

  console.log("notification updated");

  res.status(200).send({
    message: "notification updated",
    status: 200,
  });
});

app.listen(3003, () => {
  console.log("Notification service running on port 3003");
});
