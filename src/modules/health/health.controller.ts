import type { NextFunction, Request, Response } from "express";
import redis from "../../infrastructure/redis/redis-client";
import { prisma } from "../../infrastructure/prisma/prisma-client";
// import redis from "../../infrastructure/redis/redis-client";

async function healthCheck(req: Request, res: Response, next: NextFunction) {
  res.status(200).json({
    message: "Server Healthy",
    status: 200,
  });
}

async function redisCheck(req: Request, res: Response, next: NextFunction) {
  const redisResponse = await redis.ping();

  res.status(200).json({
    message: redisResponse,
    status: 200,
  });
}

async function dbCheck(req: Request, res: Response, next: NextFunction) {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: "healthy",
      database: "connected",
    });
  } catch (error) {
    res.status(503).json({
      status: "unhealthy",
      database: "disconnected",
    });
  }
}

export { healthCheck, redisCheck, dbCheck };
