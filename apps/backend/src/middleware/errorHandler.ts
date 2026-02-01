import type { Request, Response, NextFunction } from "express";
import rTracer from "cls-rtracer";
import pino from "pino";
import { ZodError } from "zod";

const logger = pino();

/**
 * Centralized error handling middleware
 * Logs errors with request context and returns appropriate HTTP responses
 */
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const requestId = rTracer.id();

  // Log error with context
  logger.error(
    {
      requestId,
      error: {
        name: err.name,
        message: err.message,
        stack: err.stack,
      },
      request: {
        method: req.method,
        url: req.url,
        headers: req.headers,
      },
    },
    "Error occurred during request processing",
  );

  // Handle Zod validation errors
  if (err instanceof ZodError) {
    res.status(400).json({
      error: "Validation failed",
      requestId,
      details: err.errors,
    });
    return;
  }

  // Default error response
  const statusCode = res.statusCode !== 200 ? res.statusCode : 500;

  res.status(statusCode).json({
    error:
      process.env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message,
    requestId,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
}
