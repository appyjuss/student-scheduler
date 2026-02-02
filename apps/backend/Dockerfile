# Multi-stage Dockerfile for backend
# Stage 1: Dependencies
FROM node:20-slim AS deps

# Install OpenSSL (Debian has OpenSSL 3.0 by default)
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

# Install pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

# Copy workspace files
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml* ./
COPY packages/config/package.json ./packages/config/package.json
COPY packages/types/package.json ./packages/types/package.json
COPY apps/backend/package.json ./apps/backend/package.json

# Install dependencies
RUN pnpm install --frozen-lockfile

# Stage 2: Builder
FROM node:20-slim AS builder

# Install OpenSSL for Prisma
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

# Copy dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/backend/node_modules ./apps/backend/node_modules
COPY --from=deps /app/packages ./packages

# Copy source code
COPY turbo.json ./
COPY packages/config ./packages/config
COPY packages/types ./packages/types
COPY apps/backend ./apps/backend

# Build shared packages first (types package must be built before backend)
WORKDIR /app
RUN pnpm --filter @student-scheduler/types build

# Generate Prisma client
WORKDIR /app/apps/backend
RUN pnpm prisma:generate

# Build application
WORKDIR /app
RUN pnpm --filter @student-scheduler/backend build

# Stage 3: Runner
FROM node:20-slim AS runner

# Install OpenSSL for Prisma runtime
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

# Install pnpm for production install
RUN corepack enable && corepack prepare pnpm@latest --activate

# Create non-root user with home directory
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 --home /home/appuser appuser

WORKDIR /app

# Copy package files for production install
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml* ./
COPY packages/config/package.json ./packages/config/package.json
COPY packages/types/package.json ./packages/types/package.json
COPY apps/backend/package.json ./apps/backend/package.json

# Install production dependencies only
RUN pnpm install --frozen-lockfile --prod --filter @student-scheduler/backend... --ignore-scripts

# Copy built application, built types package, and all node_modules (with Prisma client)
COPY --from=builder --chown=appuser:nodejs /app/apps/backend/dist ./apps/backend/dist
COPY --from=builder --chown=appuser:nodejs /app/packages/types/dist ./packages/types/dist
COPY --from=builder --chown=appuser:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=appuser:nodejs /app/apps/backend/prisma ./apps/backend/prisma

WORKDIR /app/apps/backend

USER appuser

EXPOSE 3001

ENV NODE_ENV=production

CMD ["node", "dist/index.js"]
