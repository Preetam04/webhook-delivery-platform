import { Router } from "express";
import * as eventController from "./event.controller";

const router = Router();

router.post("/", eventController.registerEvent);

export default router;
