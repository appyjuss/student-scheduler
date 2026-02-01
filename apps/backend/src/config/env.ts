import { z } from "zod";
import pino from "pino";

const logger = pino();

// Environment variable schema using Zod
const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.string().regex(/^\d+$/).transform(Number).default("3001"),
  DATABASE_URL: z.string().url().min(1, "DATABASE_URL is required"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .default("info"),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Validates environment variables on startup
 * Throws error if validation fails
 */
export function validateEnv(): Env {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    logger.error(
      { errors: result.error.format() },
      "Environment validation failed",
    );
    throw new Error("Invalid environment variables. Check logs for details.");
  }

  logger.info("Environment variables validated successfully");
  return result.data;
}
