import express from "express";

const app = express();

app.use(express.json());

app.post("/api/analytics", (req, res) => {
  const { payload } = req.body;

  console.log("Analytics updated");

  res.status(200).send({
    message: "Analytics updated",
    status: 200,
  });
});

app.listen(3001, () => {
  console.log("Analytics service running on port 3001");
});
