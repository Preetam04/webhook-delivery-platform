import type { NextFunction, Request, Response } from "express";

async function registerEvent(req: Request, res: Response, next: NextFunction) {
  try {
    res.send({
      message: "event registered",
    });
  } catch (error) {
    next(error);
  }
}

export { registerEvent };
