import { AppError } from "../../utils/app-error";
import { eventTypes } from "../../utils/event-types";
import isValidUrl from "../../utils/url-validator";
import * as SubscriptionRepository from "./subscription.repository";

async function createSubscription(endpointId: string, eventType: string) {
  if (!eventTypes.includes(eventType)) {
    throw new AppError("Event Type does not exists", 400);
  }

  const subscriptionData = await SubscriptionRepository.createSubscription(
    endpointId,
    eventType,
  );

  return subscriptionData;
}

async function getAllSubscriptions() {
  const subscriptions = await SubscriptionRepository.getAllSubscriptions();

  return subscriptions;
}

export { createSubscription, getAllSubscriptions };
