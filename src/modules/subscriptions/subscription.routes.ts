import { Router } from "express";
import * as SubscriptionsController from "./subscription.controller";

const router = Router();

router
  .route("/")
  .post(SubscriptionsController.createSubscription)
  .get(SubscriptionsController.getAllSubscriptions);

export default router;
