import express from "express";

const app = express();

app.use(express.json());

app.post("/api/inventory", async (req, res) => {
  const { payload } = req.body;

  await new Promise((res, rej) => setTimeout(res, 1500));

  console.log("inventory updated");

  res.status(200).send({
    message: "inventory updated",
    status: 200,
  });
});

app.listen(3002, () => {
  console.log("Inventory service running on port 3002");
});
