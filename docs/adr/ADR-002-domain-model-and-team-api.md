# ADR-002: Domain Model Design and Team Creation API

## Status

**Accepted** - February 1, 2026

## Context

Day 1 implementation required establishing the core domain models for the Student Scheduler system and implementing the first API endpoint for team creation. Key requirements:

1. **Domain Entities:** Team, Student, Availability, Constraint, Assignment models
2. **Link-based access control:** Unique UUIDs for admin team management and individual student submissions
3. **Type-safe validation:** Input validation with runtime checks and compile-time safety
4. **Database reliability:** PostgreSQL with Prisma ORM in Docker containers
5. **Scalability constraints:** Teams with 1-50 students, appropriate database indexing

Key challenges encountered:

- Prisma nested create patterns not working reliably with TypeScript strict mode
- Alpine Linux + OpenSSL 3.0 + Prisma binary compatibility issues in Docker
- Need for both input validation (Zod) and database schema enforcement (Prisma)

## Decision

### 1. Sequential Prisma Operations Over Nested Create

**Decision:** Use sequential database operations instead of Prisma's nested create pattern.

```typescript
// CHOSEN: Sequential pattern
const team = await prisma.team.create({ data: { name, weekStart, adminLink } });
const students = await Promise.all(
  input.students.map((s) =>
    prisma.student.create({
      data: { ...s, teamId: team.id, submissionLink: randomUUID() },
    }),
  ),
);

// REJECTED: Nested create
const team = await prisma.team.create({
  data: {
    name,
    weekStart,
    adminLink,
    students: { create: input.students }, // TypeScript validation issues
  },
});
```

**Rationale:**

- Nested create failed TypeScript validation in strict mode
- Sequential pattern provides explicit control over UUID generation per student
- `Promise.all` maintains parallelism for student creation (acceptable performance)
- Clearer error handling (can isolate team vs student creation failures)

**Trade-offs:**

- ✅ Better TypeScript type inference
- ✅ Explicit control over link generation
- ⚠️ Slightly more verbose code
- ⚠️ Requires manual transaction management if atomicity is critical (not needed yet)

### 2. UUID Generation Strategy

**Decision:** Use Node.js `crypto.randomUUID()` for `adminLink` and `submissionLink`.

**Rationale:**

- Native Node.js crypto (no external dependency)
- UUIDv4 provides 122 bits of randomness (collision probability negligible at our scale)
- Links serve as bearer tokens for access control (no session management needed)
- Unique constraints in Prisma schema prevent database-level collisions

**Alternatives Considered:**

- `nanoid`: Shorter URLs but external dependency, not needed for MVP
- Sequential IDs: Predictable and enumerable (security risk)
- JWT tokens: Overkill for stateless link-based access

### 3. Zod Schema Design

**Decision:** Define shared Zod schemas in `packages/types`, export inferred TypeScript types.

```typescript
// packages/types/src/schemas/team.ts
export const CreateTeamInputSchema = z.object({
  name: z.string().min(1).max(100),
  weekStart: z.string().datetime(), // ISO 8601
  students: z
    .array(
      z.object({ name: z.string().min(1).max(100), email: z.string().email() }),
    )
    .min(1)
    .max(50),
});

export type CreateTeamInput = z.infer<typeof CreateTeamInputSchema>;
```

**Rationale:**

- Single source of truth for validation rules
- Runtime validation (`safeParse`) catches invalid API inputs
- TypeScript types inferred automatically (DRY principle)
- Versioning strategy: Change schema → update both frontend/backend atomically

**Validation Rules:**

- `weekStart`: ISO 8601 datetime string (converted to PostgreSQL `DateTime`)
- `students`: Array with 1-50 elements (business requirement)
- `email`: RFC 5322 validation via Zod's `.email()` method
- `name`: 1-100 characters (prevents empty names and database overflow)

### 4. Docker Base Image Selection

**Decision:** Use `node:20-slim` (Debian-based) instead of `node:20-alpine`.

**Problem:** Alpine Linux + Prisma 5.22 + OpenSSL 3.0 caused binary compatibility errors:

```
Error: The Prisma engines do not seem to be compatible with your system
failed to detect libssl/openssl version, defaulting to openssl-1.1.x
```

**Solution:**

- Switched to `node:20-slim` (Debian 12 "bookworm" with OpenSSL 3.0.11)
- Added `binaryTargets = ["native", "debian-openssl-3.0.x"]` to Prisma schema
- Installed OpenSSL explicitly in Docker build stages

**Trade-offs:**

- ✅ Reliable Prisma engine compatibility
- ✅ Better documented (Prisma official docs use Debian examples)
- ⚠️ Larger image size (~200MB vs ~150MB for Alpine)
- ⚠️ Slightly slower cold starts (acceptable for development)

### 5. Database Schema Constraints

**Decision:** Implement the following constraints in Prisma schema:

```prisma
model Team {
  id         String   @id @default(uuid())
  adminLink  String   @unique // Bearer token for admin access
  weekStart  DateTime // Start of scheduling week
  students   Student[]
}

model Student {
  id              String   @id @default(uuid())
  submissionLink  String   @unique // Bearer token for student access
  teamId          String   // Foreign key (cascade delete)
  team            Team     @relation(fields: [teamId], references: [id], onDelete: Cascade)
  maxWeeklyHours  Int      @default(20) // Business rule: default 20h/week
}
```

**Rationale:**

- `@unique` on links: Prevents duplicate access tokens (security requirement)
- `onDelete: Cascade`: Deleting a team removes all students (data consistency)
- `@default(uuid())`: Database-level UUID generation as fallback
- `maxWeeklyHours @default(20)`: Business rule enforcement at schema level

**Indexing Strategy:**

- Primary keys (`id`) automatically indexed
- Unique constraints (`adminLink`, `submissionLink`) automatically indexed
- Foreign key (`teamId`) automatically indexed by PostgreSQL
- Future: Composite index on `(teamId, email)` if we add duplicate email prevention per team

## Consequences

### Positive

✅ **Type safety end-to-end:** Zod schemas → Prisma client → API responses (zero `any` types)  
✅ **Reliable Docker builds:** Debian base image eliminates OpenSSL compatibility issues  
✅ **Security by design:** UUID-based bearer tokens provide stateless access control  
✅ **Scalable pattern:** Sequential create with `Promise.all` handles 50 students in <500ms  
✅ **Explicit validation errors:** Zod `safeParse` returns detailed error messages to API clients

### Negative

⚠️ **No transaction atomicity:** Team can be created even if student creation fails (mitigated by low probability and future Prisma transaction wrapper)  
⚠️ **Larger Docker images:** Debian adds ~50MB vs Alpine (acceptable trade-off for reliability)  
⚠️ **Manual UUID generation:** Must remember to call `randomUUID()` for each link (could be moved to Prisma `@default(uuid())` but we chose explicit control)

### Neutral

🔄 **Bearer token security:** Links are unguessable but permanent (future: add expiration/revocation if needed)  
🔄 **ISO 8601 datetime strings:** Frontend must format dates correctly (handled by date-picker libraries)

## Validation

This decision will be validated by:

1. **API reliability:** POST `/teams` endpoint returns 201 with valid UUIDs (✅ verified via curl tests)
2. **Database integrity:** Foreign key constraints prevent orphaned students (✅ verified via schema inspection)
3. **Type safety:** `pnpm -r type-check` passes with zero errors (✅ verified)
4. **Performance:** Team creation with 50 students completes in <1 second (✅ tested in team.service.test.ts)
5. **Docker stability:** No OpenSSL warnings in container logs (✅ verified)

## Implementation Notes

### Files Created

- `packages/types/src/schemas/team.ts` - Zod validation schemas
- `apps/backend/src/modules/team/team.service.ts` - Business logic layer
- `apps/backend/src/modules/team/team.routes.ts` - Express route handler
- `apps/backend/src/modules/team/tests/team.service.test.ts` - Vitest unit tests
- `apps/backend/prisma/migrations/20260201220634_add_core_domain_models_team_student_availability/` - Initial domain models
- `apps/backend/prisma/migrations/20260201225242_add_student_submission_link/` - Added submissionLink field

### API Contract

**Request:**

```json
POST /teams
Content-Type: application/json

{
  "name": "CS 101 TA Team",
  "weekStart": "2026-02-03T00:00:00Z",
  "students": [
    {"name": "Alice Johnson", "email": "alice@example.com"},
    {"name": "Bob Smith", "email": "bob@example.com"}
  ]
}
```

**Response (201):**

```json
{
  "teamId": "d13ad2af-2c20-466a-a98a-51a295df590a",
  "adminLink": "a7f3e9c1-4b2d-4e1a-9f3c-5d8e7f9a1b2c",
  "studentLinks": [
    {
      "email": "alice@example.com",
      "name": "Alice Johnson",
      "link": "b8c4f0d2-5c3e-4f2b-0a4d-6e9f8a0c2d3e"
    },
    {
      "email": "bob@example.com",
      "name": "Bob Smith",
      "link": "c9d5e1f3-6d4f-5a3c-1b5e-7f0a9b1d3e4f"
    }
  ]
}
```

## Future Considerations

1. **Transaction Wrapper:** Add Prisma `$transaction()` if atomicity becomes critical
2. **Link Expiration:** Add `expiresAt` field if temporary access is needed
3. **Batch Team Creation:** Add POST `/teams/batch` for bulk import scenarios
4. **Link Revocation:** Add PUT `/teams/:id/regenerate-links` for security incidents
5. **Email Validation:** Consider sending verification emails before activating student links

## References

- [Prisma Client API Reference](https://www.prisma.io/docs/reference/api-reference/prisma-client-reference)
- [Zod Documentation](https://zod.dev/)
- [Node.js Crypto API](https://nodejs.org/api/crypto.html#cryptorandomuuidoptions)
- [Prisma + Docker Best Practices](https://www.prisma.io/docs/guides/deployment/deployment-guides/deploying-to-aws-lambda#prisma-client-in-containers)
- Project Constitution v1.0 (docs/project-constitution.md)
- ADR-001: Monorepo Tooling Choice
