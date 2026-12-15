import { prisma } from "../../infrastructure/prisma/prisma-client";
import { AppError } from "../../utils/app-error";

async function registerEndpoint(name: string, url: string) {
  const endpointExists = await prisma.endpoints.findFirst({
    where: {
      url,
    },
  });

  if (endpointExists !== null) {
    throw new AppError("URL already exists", 400);
  }

  const endpoint = await prisma.endpoints.create({
    data: {
      name,
      url,
    },
  });

  if (endpoint === null) {
    throw new AppError("Error creating a endpoint", 500);
  }

  return endpoint;
}

async function getAllEndpoints() {
  const endpoints = await prisma.endpoints.findMany();

  return endpoints;
}

export { registerEndpoint, getAllEndpoints };
