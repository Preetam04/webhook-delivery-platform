import type { NextFunction, Request, Response } from "express";

async function registerEvent(req: Request, res: Response, next: NextFunction) {
  try {
  } catch (error) {
    next(error);
  }
}

export { registerEvent };
