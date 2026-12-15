import { Router } from "express";
import * as EndpointController from "./endpoints.controller";

const router = Router();

router
  .route("/")
  .post(EndpointController.registerEndpoint)
  .get(EndpointController.getAllEndpoints);

export default router;
