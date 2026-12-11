import express from "express";

const app = express();

app.use(express.json());

app.post("/api/inventory", (req, res) => {
  const { payload } = req.body;

  console.log("inventory updated");

  res.status(200).send({
    message: "inventory updated",
    status: 200,
  });
});

app.listen(3002, () => {
  console.log("Inventory service running on port 3002");
});
