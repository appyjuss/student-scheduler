# Student Scheduler

A team-based scheduling application built with React, Express, Prisma, and PostgreSQL in a TurboRepo monorepo.

## 🏗️ Architecture

This project follows a **monorepo architecture** using TurboRepo and pnpm workspaces. See [ADR-001](./docs/adr/ADR-001-monorepo-tooling-choice.md) for the full architectural decision rationale.

### Project Structure

```
student-scheduler/
├── apps/
│   ├── backend/        # Express API with Prisma + PostgreSQL
│   └── frontend/       # Vite + React SPA
├── packages/
│   ├── types/          # Shared Zod schemas → TypeScript types
│   └── config/         # Shared ESLint/Prettier/TS configs
├── docs/
│   ├── adr/           # Architecture Decision Records
│   └── project-constitution.md  # Project guardrails
└── docker-compose.yml
```

## 🚀 Quick Start

### Prerequisites

- **Node.js** >= 20.0.0
- **pnpm** >= 9.0.0
- **Docker** and **Docker Compose**

### Installation

```bash
# Install dependencies
pnpm install

# Set up Husky hooks
pnpm prepare

# Copy environment files
cp apps/backend/.env.example apps/backend/.env
```

### Development

```bash
# Start PostgreSQL + Backend (containers)
docker compose up -d

# In a separate terminal, run Prisma migrations
cd apps/backend
pnpm prisma:migrate

# Generate Prisma client
pnpm prisma:generate

# Start frontend dev server (locally)
cd ../..
pnpm --filter @student-scheduler/frontend dev
```

The application will be available at:

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:3001
- **Health Check:** http://localhost:3001/health

### Alternative: Full Stack Development

```bash
# Run both frontend and backend locally (without Docker)
# 1. Start PostgreSQL only
docker compose up postgres -d

# 2. Run backend locally
cd apps/backend
pnpm dev

# 3. In another terminal, run frontend
cd apps/frontend
pnpm dev
```

## 📦 Available Commands

### Root-level commands (run from project root):

```bash
pnpm dev          # Start all apps in development mode
pnpm build        # Build all apps and packages
pnpm lint         # Lint all code
pnpm type-check   # Type-check all TypeScript
pnpm format       # Format all code with Prettier
```

### Backend-specific commands:

```bash
cd apps/backend
pnpm dev                  # Start dev server with hot reload
pnpm build                # Build for production
pnpm start                # Run production build
pnpm prisma:generate      # Generate Prisma client
pnpm prisma:migrate       # Run migrations (dev)
pnpm prisma:deploy        # Deploy migrations (prod)
```

### Frontend-specific commands:

```bash
cd apps/frontend
pnpm dev          # Start Vite dev server
pnpm build        # Build for production
pnpm preview      # Preview production build
```

## 🧪 Testing & Quality Gates

### Pre-commit Hooks

Husky automatically runs these checks before each commit:

- **lint-staged:** Lints and formats only changed files
- **commitlint:** Enforces [Conventional Commits](https://www.conventionalcommits.org/)

Example commit messages:

```bash
feat: add team creation endpoint
fix: resolve scheduling conflict edge case
docs: update ADR-001 with deployment notes
refactor: extract validation logic to shared package
```

### Manual Quality Checks

```bash
# Run linter
pnpm lint

# Type-check without building
pnpm type-check

# Format all files
pnpm format
```

## 🐳 Docker & Deployment

### Development Containers

```bash
# Start all services
docker compose up

# Rebuild containers after dependency changes
docker compose up --build

# View logs
docker compose logs -f backend

# Stop all services
docker compose down

# Remove volumes (database data)
docker compose down -v
```

### Production Build

```bash
# Build production images
docker compose -f docker-compose.prod.yml build

# Deploy to production (example)
docker compose -f docker-compose.prod.yml up -d
```

## 📚 Documentation

- **[Project Constitution](./docs/project-constitution.md)** - Non-negotiable architectural guardrails
- **[ADRs](./docs/adr/)** - Architecture Decision Records

### Key Technologies

| Layer               | Technology      | Purpose                               |
| ------------------- | --------------- | ------------------------------------- |
| **Frontend**        | React 18 + Vite | Fast, modern UI development           |
| **Backend**         | Express.js      | RESTful API server                    |
| **Database**        | PostgreSQL 16   | Relational data storage               |
| **ORM**             | Prisma          | Type-safe database access             |
| **Validation**      | Zod             | Runtime type validation               |
| **Logging**         | Pino            | Structured JSON logging               |
| **Build**           | TurboRepo       | Monorepo task orchestration           |
| **Package Manager** | pnpm            | Fast, efficient dependency management |

## 🛠️ Troubleshooting

### Database connection errors

```bash
# Check if PostgreSQL is running
docker compose ps

# Restart database
docker compose restart postgres

# View database logs
docker compose logs postgres
```

### Port conflicts

If ports 3000, 3001, or 5432 are already in use, update these files:

- `docker-compose.yml` (for PostgreSQL and backend)
- `apps/frontend/vite.config.ts` (for frontend)
- `apps/backend/.env` (for backend port)

### Prisma client errors

```bash
# Regenerate Prisma client
cd apps/backend
pnpm prisma:generate

# Reset database (WARNING: deletes all data)
pnpm prisma migrate reset
```

### TypeScript errors after pulling changes

```bash
# Clean and rebuild
pnpm clean  # If clean script exists, or manually delete dist/ folders
pnpm build
```

## 🤝 Contributing

### Agent Prompt Guidelines

When using AI coding assistants:

1. **Always reference the Project Constitution:** Prompt with "Follow rules from docs/project-constitution.md"
2. **Scope changes clearly:** E.g., "Modify backend only" or "Update shared types package"
3. **Enforce type safety:** No `any` types, strict mode required
4. **Use Pino for logging:** Never use `console.log`
5. **Validate with Zod:** All API inputs/outputs must have Zod schemas

### Development Workflow

1. Create a feature branch: `git checkout -b feat/your-feature`
2. Make changes following the constitution
3. Pre-commit hooks will validate your code
4. Push and create a pull request
5. Ensure CI passes (lint, type-check, build)

## 📄 License

ISC

## 👤 Author

zen
