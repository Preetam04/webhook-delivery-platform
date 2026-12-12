import type { NextFunction, Request, Response } from "express";

import * as hookServices from "./hooks.services";
import type { Event } from "../../../generated/prisma/client";

async function registerEvent(req: Request, res: Response, next: NextFunction) {
  try {
    const { type, payload } = req.body;

    const data: Event = await hookServices.registerEvent(type, payload);

    res
      .status(200)
      .json({
        status: 201,
        message: "Event Registered Successfully",
        eventId: data.id,
      });
  } catch (error) {
    next(error);
  }
}

export { registerEvent };
