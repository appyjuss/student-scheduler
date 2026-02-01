import { PrismaClient } from "@prisma/client";
import pino from "pino";
import type { Prisma } from "@prisma/client";

const logger = pino();

/**
 * Singleton Prisma Client instance
 * Prevents multiple instances in development with hot reload
 */
const prismaClientSingleton = () => {
  return new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? (["query", "error", "warn"] as Prisma.LogLevel[])
        : (["error"] as Prisma.LogLevel[]),
  });
};

declare global {
  // eslint-disable-next-line no-var
  var prismaGlobal: undefined | ReturnType<typeof prismaClientSingleton>;
}

export const prisma = globalThis.prismaGlobal ?? prismaClientSingleton();

if (process.env.NODE_ENV !== "production") {
  globalThis.prismaGlobal = prisma;
}

// Test connection on startup (don't crash if it fails)
prisma
  .$connect()
  .then(() => {
    logger.info("Database connected successfully");
  })
  .catch((error: Error) => {
    logger.error(
      { error },
      "Database connection failed on startup - will retry on first query",
    );
  });
