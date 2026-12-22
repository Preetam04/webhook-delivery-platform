import express from "express";

const app = express();

app.use(express.json());

app.post("/api/analytics", async (req, res) => {
  const { payload } = req.body;

  await new Promise((res, rej) => setTimeout(res, 1500));

  console.log("Analytics updated");

  res.status(200).send({
    message: "Analytics updated",
    status: 200,
  });
});

app.listen(3001, () => {
  console.log("Analytics service running on port 3001");
});
