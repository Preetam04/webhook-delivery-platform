import type { NextFunction, Request, Response } from "express";
import * as SubscriptionService from "./subscription.service";
import { AppError } from "../../utils/app-error";

async function createSubscription(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { endpointId, eventType } = req.body;

    if (!endpointId || !eventType) {
      throw new AppError("Please provide the data", 400);
    }

    const subscription = await SubscriptionService.createSubscription(
      endpointId,
      eventType,
    );

    res.status(201).json({
      status: 201,
      message: "Subscription created succesfully",
      subscription,
    });
  } catch (error) {
    next(error);
  }
}

async function getAllSubscriptions(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const allSubscriptions = await SubscriptionService.getAllSubscriptions();

    console.log(allSubscriptions);

    res.status(200).json({
      message: "All subscription fetched Successfully",
      status: 200,
      subscriptions: allSubscriptions,
    });
  } catch (err) {
    next(err);
  }
}

export { createSubscription, getAllSubscriptions };
