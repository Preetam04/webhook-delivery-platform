import express from "express";
import { PORT } from "./env";
import HealthRoutes from "./modules/health/health.routes";
import HookRoutes from "./modules/hooks/hooks.routes";
import EndpointsRoutes from "./modules/endpoints/endpoints.routes";
import { errorMiddleware } from "./middlewares/error.middleware";

const app = express();

app.use(express.json());

app.use("/api/v1/health", HealthRoutes);
app.use("/api/v1/events", HookRoutes);
app.use("/api/v1/endpoints", EndpointsRoutes);

app.use(errorMiddleware);

app.listen(PORT, () => {
  console.log(`Server running at Port ${PORT}`);
});
