import express, { type Express } from "express";
import rTracer from "cls-rtracer";
import { pinoHttp } from "pino-http";
import pino from "pino";
import { config } from "./config";
import { validateEnv } from "./config/env";
import { healthRouter } from "./routes/health";
import { errorHandler } from "./middleware/errorHandler";
import { prisma } from "./db/client";

// Validate environment variables on startup
validateEnv();

// Create Pino logger instance
const logger =
  config.nodeEnv === "development"
    ? pino({
        level: config.logLevel,
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "HH:MM:ss Z",
            ignore: "pid,hostname",
          },
        },
      })
    : pino({
        level: config.logLevel,
      });

const app: Express = express();

// Request ID middleware (must be first)
app.use(rTracer.expressMiddleware());

// HTTP request logging with Pino
app.use(
  pinoHttp({
    logger,
    genReqId: (req) => (req.id || rTracer.id()) as string,
    customLogLevel: (_req, res, err) => {
      if (res.statusCode >= 400 && res.statusCode < 500) return "warn";
      if (res.statusCode >= 500 || err) return "error";
      return "info";
    },
  }),
);

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use("/health", healthRouter);
app.use("/ready", healthRouter);

// API routes
import { teamRouter } from "./modules/team/team.routes";
app.use("/teams", teamRouter);

// Root endpoint
app.get("/", (_req, res) => {
  logger.info({ requestId: rTracer.id() }, "Root endpoint called");
  res.json({
    message: "Student Scheduler API",
    version: "1.0.0",
    status: "operational",
  });
});

// Error handling middleware (must be last)
app.use(errorHandler);

// Graceful shutdown handler
const gracefulShutdown = async (signal: string) => {
  logger.info(`Received ${signal}, closing server gracefully...`);

  await prisma.$disconnect();
  logger.info("Database connection closed");

  process.exit(0);
};

process.on("SIGTERM", () => {
  void gracefulShutdown("SIGTERM");
});
process.on("SIGINT", () => {
  void gracefulShutdown("SIGINT");
});

// Start server
const server = app.listen(config.port, () => {
  logger.info(
    {
      port: config.port,
      nodeEnv: config.nodeEnv,
    },
    "Server started successfully",
  );
});

// Export server instance
export type { Express } from "express";

export { app, server, logger };
