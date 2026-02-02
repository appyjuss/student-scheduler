# Project Constitution for Student Scheduler

**Version:** 1.0

**Date:** February 1, 2026

**Author:** zen (with Grok collaboration)

**Purpose:** This constitution defines the **non-negotiable architectural guardrails** for the Student Scheduler project. It ensures consistency, maintainability, and scalability while allowing agents (AI coding assistants) to handle mid-complexity tasks efficiently. All decisions, code, and changes must align with these rules. Violations require an ADR (Architecture Decision Record) to amend the constitution.

This document is **living** — revisit quarterly or on major milestones. It's inspired by engineering best practices (e.g., Google's Eng Practices, AWS Well-Architected Framework) but tailored for a solo/small-team, agent-assisted greenfield project using React + Node/Express + Prisma + PostgreSQL in a TurboRepo monorepo.

## Core Principles (The "Why" Behind the Rails)

1. **Change is Cheap, Debt is Expensive:** Design for easy evolution (e.g., add auth or multi-tenancy later) without rewrites. Agents accelerate code generation, so rails prevent "fast but fragile" outcomes.
2. **Boring Tech Wins:** Prioritize stable, minimal tools over hype. If a vanilla solution works, use it.
3. **Ownership Over Automation:** Agents generate; you (zen) review, integrate, and own. No unchecked merges.
4. **Measure Twice, Code Once:** Enforce lint/test/build gates before commits. Automate enforcement where possible.
5. **Security & Reliability by Default:** Assume growth; build habits that scale to 100+ users without panic.
6. **Simplicity is Scalability:** Keep the system understandable by one person. If it feels complex, simplify.

## Non-Negotiable Rules (The Guardrails)

These are **hard invariants**. Break them only via ADR + explicit approval (from yourself or future collaborators). Agents must be prompted to adhere strictly.

### 1. **Architecture & Structure**

- **Monorepo Only:** All code lives in the TurboRepo + pnpm setup. No separate repos for features.
- **Modular Monolith:** Keep it monolithic but with clear boundaries (e.g., `/modules/scheduling/` owns generation logic). No premature microservices.
- **Folder Conventions:** Follow the exact structure (apps/frontend, apps/backend, packages/types, etc.). New folders require ADR.
- **API Design:** RESTful only (no GraphQL yet). Use Zod for all inputs/outputs. Internal services communicate via functions, not HTTP (until split needed).
- **State Management (Frontend):** React Context first; add Zustand only if measured re-renders exceed 10ms. No Redux/MobX.
- **Database Access:** Prisma only — no raw SQL. Schema changes via migrations. Indexes on all time/student queries.
- **Container-First:** All dev/prod runs via Docker Compose. No local Node/Postgres without containers.

### 2. **Code Quality & Practices**

- **TypeScript Strict:** 100% TS coverage, strict mode on. No `any` or implicit returns.
- **Logging:** Pino only — no console.log. Structured JSON in prod.
- **Error Handling:** Centralized middleware (Express). All errors logged with context (request ID).
- **Testing:** 80% coverage minimum (Jest/Vitest). Unit for logic (e.g., greedy algorithm), integration for APIs, E2E for UI flows (Cypress).
  - **Coverage Gates:**
    - New code must maintain ≥80% coverage (measured per-PR/commit)
    - CI fails if total coverage drops below threshold
    - Agents must generate tests in same commit as implementation
    - Exception: Prototypes can skip tests if flagged with `TODO: tests` + tracked issue
- **Dependencies:**
  - Approve new ones manually (use Bundlephobia to check size <50KB gzipped).
  - Core only: React, Express, Prisma, Zod, Pino, date-fns, react-dnd.
  - No auto-adds by agents (e.g., no ShadCN/UI kits unless ADR justifies).
  - Audit weekly: `pnpm audit --fix`.
- **Commit Hygiene:** Conventional Commits (feat/fix/refactor). Pre-commit: lint + test + tsc.
- **Pre-commit Hooks:**
  - **Lint-staged config:** Only runs `prettier --write` (installed at root via pnpm)
  - **Why not ESLint in pre-commit?** ESLint lives in workspace packages, not root. Run `pnpm -r lint` manually before commits or rely on CI
  - **Config location:** `.lintstagedrc.json` must use `pnpm exec prettier` to avoid PATH issues
  - **Manual quality checks:** Always run `pnpm -r type-check && pnpm -r lint && pnpm -r test` before pushing
- **Agent Workflow:**
  - Prompt agents with: "Generate code adhering to Project Constitution rules X,Y,Z. No new deps. Use Pino for logs."
  - Review 100%: Run locally, check for violations, regenerate if needed.
  - Limit agent scope: One file/feature per prompt.

### 3. **Security & Configuration**

- **Secrets:** .env only (never committed). Use dotenv + Zod validation on startup.
- **Auth (MVP):** Link-based only. Plan for JWT/OAuth in v2 — stub endpoints now.
- **Input Sanitization:** Zod everywhere. Rate-limit APIs (express-rate-limit).
- **Environment Parity:** Local = staging = prod (via env vars). Use feature flags (e.g., simple process.env) for experiments.

### 4. **Observability & Monitoring**

- **Logs:** Always include correlation IDs.
- **Metrics:** Basic (Prometheus stub if needed later). Track generation time, error rates.
- **Errors:** Sentry integration post-MVP, but log all now.
- **Debugging:** No prod data dumps — use queries only.

### 5. **Deployment & Operations**

- **CI/CD:** GitHub Actions minimum (lint/test/build/deploy). Fail on violations.
- **Deployment Target:** Vercel (frontend) + Railway/Render (backend + DB). No manual deploys.
- **Migrations:** Prisma Migrate in CI — zero-downtime mindset (even if not implemented yet).
- **Rollback Plan:** Versioned deploys; keep old images.

### 6. **Documentation & Decisions**

- **ADRs:** Required for any rule bend or major choice. Use MADR template in /docs/adr/.
- **READMEs:** Per app/package. Include "Agent Prompt Guidelines" section.
- **Onboarding:** Assume a new dev (or future you) joins — make "pnpm install && docker compose up" sufficient.

### 7. Observability & Monitoring

- Mandatory stack: Pino + cls-rtracer → request IDs
  Sentry for error tracking (free tier)
  Swagger auto-generated from Zod schemas via zod-to-openapi
  /health and /ready endpoints required before first deploy

## Enforcement Mechanisms

- **Tools:** Husky + lint-staged for pre-commit checks. TurboRepo pipelines for builds.
- **Reviews:** Self-review checklist before merge: "Does this violate any rule? If yes, ADR first."
- **Audits:** Monthly: Run ESLint, depcheck, test coverage. Fix immediately.
- **Amendments:** Via ADR. Example: "ADR 005: Adding Zustand for State Management" — must justify why Context failed.

## References & Inspirations

- Google's Engineering Practices
- 12 Factor App Principles
- AWS Well-Architected Framework (Reliability pillar)
- TurboRepo Docs (for monorepo specifics)

This constitution keeps the project **agent-friendly** (fast iteration) but **debt-resistant** (strong rails).
