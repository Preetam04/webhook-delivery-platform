import type { NextFunction, Request, Response } from "express";
import * as EndpointServices from "./endpoints.service";

async function registerEndpoint(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { name, url } = req.body;

    const endpoint = await EndpointServices.registerEndpoint(name, url);

    res.status(201).json({
      status: 201,
      message: "Endpoint registered successfully",
      endpoint,
    });
  } catch (error) {
    next(error);
  }
}

async function getAllEndpoints(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const allRegisteredEndpoints = await EndpointServices.getAllEndpoints();

    res.status(200).json({
      status: 200,
      message: "All registered endpoints fetched successfully",
      events: allRegisteredEndpoints,
    });
  } catch (error) {
    next(error);
  }
}

export { registerEndpoint, getAllEndpoints };
