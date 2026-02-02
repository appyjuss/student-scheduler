import type { Router as RouterType } from "express";
import { Router } from "express";
import rTracer from "cls-rtracer";
import pino from "pino";
import { prisma } from "../db/client";

const logger = pino();
const router: RouterType = Router();

/**
 * Basic health check endpoint
 * Returns 200 if server is running
 */
router.get("/", (_req, res) => {
  logger.info({ requestId: rTracer.id() }, "Health check called");

  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

/**
 * Readiness check endpoint
 * Returns 200 if server is ready to accept requests (DB connected)
 */
router.get("/ready", (_req, res) => {
  const requestId = rTracer.id();
  logger.info({ requestId }, "Readiness check called");

  void (async () => {
    try {
      // Check database connection
      await prisma.$queryRaw`SELECT 1`;

      res.status(200).json({
        status: "ready",
        timestamp: new Date().toISOString(),
        database: "connected",
      });
    } catch (error) {
      logger.error({ requestId, error }, "Readiness check failed");

      res.status(503).json({
        status: "not_ready",
        timestamp: new Date().toISOString(),
        database: "disconnected",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  })();
});

export { router as healthRouter };
