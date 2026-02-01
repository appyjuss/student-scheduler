# ADR-001: Monorepo Architecture with TurboRepo and pnpm Workspaces

## Status

**Accepted** - February 1, 2026

## Context

The Student Scheduler project requires a maintainable, scalable architecture that supports:

1. Code sharing between frontend and backend (TypeScript types, validation schemas)
2. Consistent tooling and configuration across all packages
3. Efficient development workflow with hot-reload and fast builds
4. Type-safe communication between client and server
5. Future extensibility (adding mobile app, CLI tools, etc.)
6. Solo/small-team development with AI agent assistance

Key constraints:

- Must remain simple enough for one developer to understand entirely
- Must enforce strict type safety and code quality
- Must minimize boilerplate and dependency duplication
- Must support container-first development (Docker Compose)

## Decision

We will use a **monorepo architecture** with the following stack:

### Package Manager & Build System

- **pnpm workspaces** for dependency management
  - Faster than npm/yarn (content-addressable storage)
  - Strict dependency resolution (no phantom dependencies)
  - Efficient disk space usage
- **TurboRepo** for build orchestration
  - Intelligent caching of build/lint/test tasks
  - Task parallelization
  - Simple pipeline configuration

### Repository Structure

```
student-scheduler/
├── apps/
│   ├── backend/        # Express + Prisma API
│   └── frontend/       # Vite + React SPA
├── packages/
│   ├── types/          # Shared Zod schemas → TypeScript types
│   ├── config/         # Shared ESLint/Prettier/TS configs
│   └── (future: ui, db, utils)
├── docs/
│   └── adr/           # Architecture Decision Records
└── docker-compose.yml
```

### Technology Choices

**Backend:**

- **Node.js 20** (LTS, native ESM support)
- **Express.js** (minimal, well-understood, RESTful APIs)
- **Prisma + PostgreSQL** (type-safe ORM, migration-first)
- **Pino** (structured logging, production-grade performance)
- **Zod** (runtime validation + TypeScript inference)

**Frontend:**

- **Vite** (fast dev server, optimized builds)
- **React 18** (well-documented, large ecosystem)
- **TypeScript strict mode** (enforced type safety)
- No state management library initially (React Context first)

**Shared Tooling:**

- **TypeScript 5.3+** with strict mode across all packages
- **ESLint** (consistent code style, no console.log enforcement)
- **Prettier** (auto-formatting)
- **Husky + lint-staged** (pre-commit hooks for quality gates)
- **Conventional Commits** (enforced via commitlint)

### Alternatives Considered

#### 1. Polyrepo (separate repositories)

- **Rejected:** Increases friction for type sharing, version coordination, and CI/CD complexity
- Would require publishing internal packages to npm or using git submodules
- Makes atomic changes across frontend/backend impossible

#### 2. Yarn Workspaces + Nx

- **Rejected:** Nx is more opinionated and adds complexity we don't need yet
- TurboRepo is simpler and sufficient for our current scale
- pnpm is faster and more reliable than Yarn

#### 3. Next.js Full-Stack Framework

- **Rejected per Project Constitution:** Team prefers separation of concerns
- Harder to reason about backend logic mixed with frontend
- Overcomplicates deployment (we want separate frontend/backend containers)
- Server components add learning curve without clear benefit for this use case

#### 4. GraphQL instead of REST

- **Rejected:** Adds complexity (schema stitching, resolver boilerplate)
- Zod + REST provides simpler type safety
- Can migrate later if needed (via ADR amendment)

## Consequences

### Positive

✅ **Single source of truth for types:** Zod schemas in `packages/types` → inferred TypeScript types used in both apps  
✅ **Fast iteration:** Turbo caching + pnpm speed = sub-second rebuilds  
✅ **Consistency:** Shared ESLint/Prettier configs enforce uniform code style  
✅ **Simple deployment:** Each app builds independently, deploys to separate containers  
✅ **Extensibility:** Easy to add new packages (e.g., `@student-scheduler/ui` for shared components)  
✅ **AI agent-friendly:** Clear boundaries make it easy to scope prompts ("modify backend only")

### Negative

⚠️ **Monorepo learning curve:** Team must understand workspace protocols (but mitigated by tooling simplicity)  
⚠️ **Build coordination:** Must ensure correct task dependencies in Turbo pipeline (but failures are caught in CI)  
⚠️ **Dependency conflicts:** Shared dependencies must use compatible versions (but pnpm helps enforce this)

### Neutral

🔄 **Commit discipline:** Requires conventional commits (enforced by hooks, so not a manual burden)  
🔄 **Local setup:** Requires pnpm + Docker (documented in README, one-time setup)

## Validation

This decision will be validated by:

1. **Developer velocity:** Can features spanning frontend/backend be implemented in <1 day?
2. **Type safety:** Zero runtime type mismatches in production (enforced by Zod)
3. **Build performance:** CI builds complete in <3 minutes on free-tier GitHub Actions
4. **Agent effectiveness:** Can AI assistants make changes without breaking unrelated code? (measured by pre-commit hook pass rate)

## Notes

- This ADR supersedes any prior undocumented architecture discussions
- Future changes to core stack (e.g., adding GraphQL, switching to microservices) require a new ADR
- Quarterly review scheduled for May 1, 2026 to reassess if this architecture still fits project needs

## References

- [TurboRepo Documentation](https://turbo.build/repo/docs)
- [pnpm Workspaces Guide](https://pnpm.io/workspaces)
- [Google's Monorepo Philosophy](https://research.google/pubs/pub45424/)
- Project Constitution v1.0 (docs/project-constitution.md)
