import express from "express";
import { PORT } from "./env";
import HealthRoutes from "./modules/health/health.routes";
import HookRoutes from "./modules/hooks/hooks.routes";
import EndpointsRoutes from "./modules/endpoints/endpoints.routes";
import SubscriptionsRoutes from "./modules/subscriptions/subscription.routes";
import { errorMiddleware } from "./middlewares/error.middleware";

const app = express();

app.use(express.json());

const version = "/api/v1";

app.use(`${version}/health`, HealthRoutes);
app.use(`${version}/events`, HookRoutes);
app.use(`${version}/endpoints`, EndpointsRoutes);
app.use(`${version}/subscriptions`, SubscriptionsRoutes);

app.use(errorMiddleware);

app.listen(PORT, () => {
  console.log(`Server running at Port ${PORT}`);
});
