import express from "express";
import { PORT } from "./env";
import healthRoutes from "./modules/health/health.routes";
import eventRoutes from "./modules/health/health.routes";
import { errorMiddleware } from "./middlewares/error.middleware";

const app = express();

app.use(express.json());

app.use("/api/v1/health", healthRoutes);
app.use("/api/v1/events", eventRoutes);

app.use(errorMiddleware);

app.listen(PORT, () => {
  console.log(`Server running at Port ${PORT}`);
});
