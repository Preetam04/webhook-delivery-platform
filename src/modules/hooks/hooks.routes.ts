import { Router } from "express";
import * as hookController from "./hooks.controller";

const router = Router();

router.post("/hooks", hookController.registerEvent);

export default router;
