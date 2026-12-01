import express from "express";
import { PORT } from "./env";
import healthRoutes from "./modules/health/health.routes";

const app = express();

app.use("/api/v1/health", healthRoutes);

app.listen(PORT, () => {
  console.log(`Server running at Port ${PORT}`);
});
