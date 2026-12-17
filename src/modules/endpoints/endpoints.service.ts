import { AppError } from "../../utils/app-error";
import isValidUrl from "../../utils/url-validator";
import * as EndpointRepository from "./endpoints.repository";

async function registerEndpoint(name: string, url: string) {
  if (!isValidUrl(url)) {
    throw new AppError("Url not valid", 400);
  }

  const endpoint = await EndpointRepository.registerEndpoint(name, url);

  return endpoint;
}

async function getAllEndpoints() {
  return await EndpointRepository.getAllEndpoints();
}

export { registerEndpoint, getAllEndpoints };
