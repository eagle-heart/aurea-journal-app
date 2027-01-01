# Milestone 2B — Backend Journal CRUD Implementation Plan

**Status: implemented and locally verified; GitHub-hosted CI execution pending.**

The user approved this plan and all recommended decisions, including the shared 64-code-point emoji limit, in conversation. The sections below retain the approved design; implementation results and deviations are recorded at the end.

This plan delivers an independently runnable NestJS Journal API backed by MySQL. It preserves the existing frontend workflow and keeps unauthenticated Journal endpoints disabled by default and unavailable in production.

## 1. Current codebase assessment

The repository is ahead of the supplied Milestone 1 baseline: frontend Journal CRUD and its shared domain package already exist.

| Area                | Verified state                                                                                 | Plan                                          |
| ------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Workspace           | npm workspaces: `packages/domain`, `apps/mobile`, `apps/api`; one root lockfile                | Preserve                                      |
| API                 | NestJS 12, CommonJS, strict TypeScript                                                         | Follow existing conventions                   |
| Routing             | Global `/api` prefix; `/api/health`; no versioning                                             | Add `/api/journals`                           |
| Configuration       | `@nestjs/config`, explicit API `.env` resolution, pure environment validator                   | Extend rather than replace                    |
| Startup             | Database-free; localhost binding by default; shutdown hooks enabled                            | Preserve when CRUD is disabled                |
| Prisma              | Prisma 7 CLI; MySQL datasource; validated URL in `prisma.config.ts`                            | Add first model, client, adapter, migrations  |
| Runtime persistence | No Prisma client, adapter, service, or database connection                                     | Introduce only when CRUD is enabled           |
| Shared domain       | `@aurea/domain`, dual ESM/CommonJS exports, framework-independent Journal types and validation | Reuse                                         |
| Testing             | Jest 30, `ts-jest`, Supertest, existing VM-module launcher                                     | Extend; no runner replacement                 |
| Database tools      | `db:validate`; read-only `db:check` running `SELECT 1`                                         | Preserve both                                 |
| Local MySQL         | Native MySQL 8.4 setup documented; current example user has SELECT only                        | Extend documented privileges and provisioning |
| CI                  | Existing quality job; no real MySQL service                                                    | Add separate database-backed job              |
| Privacy             | No configured request-body logging; CORS disabled                                              | Preserve                                      |

### Existing contracts to retain

`packages/domain/src/journal.ts` already defines:

- The exact five-field baseline `Journal`.
- `JournalInput`: name and emoji.
- `JournalChanges`: name, emoji, **and `updatedAt`**, intended for local persistence.
- Name normalization and validation.
- Grapheme-aware emoji validation.

The frontend already uses:

- UUID v4 identifiers.
- Names trimmed to 1–80 Unicode code points.
- Duplicate names.
- `createdAt` descending, then ID ascending.
- No timestamp change for unchanged normalized content.
- Idempotent deletion.

**Important:** `JournalChanges` must not become the PATCH request type because it permits a client-supplied timestamp.

### Documentation and instructions reviewed

Reviewed `README.md`, `docs/development.md`, `docs/journal-management.md`, both existing implementation plans, API configuration/tests, shared-package configuration/tests, and CI.

No repository or checked ancestor `AGENTS.md` was found. No separate product-requirements document or ADR collection was found. Historical plan descriptions are superseded by the current code and this milestone’s requirements.

The local secret `.env` was not inspected. MySQL availability, credentials, and successful connectivity remain unverified.

## 2. Requirements and scope

### Functional requirements

- Create, list, retrieve, partially update, and permanently delete journals.
- Persist client-generated UUIDs without replacement.
- Store only the approved Journal fields.
- Generate timestamps on the server for remote records.
- Return deterministic collections.
- Validate requests and return consistent, sanitized errors.
- Preserve data across API restarts.
- Work without running the frontend.

### Non-functional requirements

- Unauthenticated CRUD is available only through explicit development/test opt-in.
- Production cannot enable these endpoints.
- Ordinary startup, unit tests, and existing health HTTP tests remain database-free.
- Use real MySQL for database-specific verification.
- Prevent destructive tests from targeting development or production databases.
- Preserve existing tooling and avoid speculative abstractions.
- Do not log journal payloads, database credentials, or raw database exceptions.

### Exclusions

No frontend feature changes, IndexedDB changes, HTTP frontend repository, authentication, synchronization, entries, ownership infrastructure, soft deletion, pagination infrastructure, AI, or native work.

## 3. Proposed backend architecture

```text
HTTP request
  → environment restriction
  → request validation
  → JournalsController
  → JournalsService
  → PrismaService
  → MySQL
  → explicit Journal response mapping
```

### Responsibilities

| Component                        | Responsibility                                                                                             |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Application composition          | Load and validate configuration; include Journal/Prisma modules only when enabled                          |
| `JournalsModule`                 | Own Journal HTTP and application behavior                                                                  |
| `JournalsController`             | Routes, status codes, DTO binding, delegation                                                              |
| `JournalsService`                | Normalization, no-op detection, timestamps, persistence operations, expected persistence-error translation |
| `PrismaModule` / `PrismaService` | One client/pool per application; connection and shutdown lifecycle                                         |
| Request DTOs and focused pipes   | Runtime shape checks, allowed fields, UUID validation, shared domain validation                            |
| Response mapper                  | Convert Prisma dates into the exact shared Journal response                                                |
| Journal-scoped exception filter  | Stable, sanitized error envelope                                                                           |

### Repository abstraction decision

**Use direct Prisma access through `JournalsService`.**

A separate repository interface is not justified for one small backend feature with one persistence implementation. Unit tests can replace `PrismaService`; integration tests verify the actual implementation.

Reconsider a repository only when a concrete second implementation or substantial persistence complexity exists.

### Module composition and configuration

Use conditional application composition rather than registering controllers and merely hoping a guard blocks them:

- Always include configuration and health.
- Include Journal and Prisma providers only when explicitly enabled.
- Use one authoritative environment load/validation path.
- Pass validated configuration into application/module construction.
- Preserve current `.env` location, process-variable precedence, and test exclusion.
- Apply identical composition in executable startup and HTTP tests.

A Journal-level environment guard provides defense in depth if the module is accidentally registered elsewhere.

### Error propagation

- Input failures → controlled `400`.
- Known Prisma constraint/missing-record failures → controlled domain HTTP errors.
- Connection/pool failures during requests → sanitized `503`.
- Unexpected failures → sanitized `500`.
- Startup connection failure with CRUD enabled → fail startup without dumping configuration.

No generic result wrapper, event bus, CQRS layer, or generic repository framework is proposed.

## 4. Shared domain and frontend coordination

### Preserve the existing model exactly

```typescript
export interface Journal {
  id: string;
  name: string;
  emoji: string;
  createdAt: string;
  updatedAt: string;
}
```

### Proposed API contracts

Add framework-independent contracts to the existing `@aurea/domain` package:

| Contract               | Fields                                                           |
| ---------------------- | ---------------------------------------------------------------- |
| `CreateJournalRequest` | Required `id`, `name`, `emoji`                                   |
| `UpdateJournalRequest` | Optional `name`, optional `emoji`; runtime requires at least one |
| `JournalResponse`      | Alias of `Journal`                                               |
| List response          | `Journal[]`                                                      |
| Error response         | Shape defined in Section 8                                       |

Nest DTOs implement these contracts but remain inside `apps/api`. Shared interfaces are not runtime validators.

### Authority and mutability

| Field       | POST                    | PATCH    | Authority                                    |
| ----------- | ----------------------- | -------- | -------------------------------------------- |
| `id`        | Required client UUID v4 | Rejected | Client selects identity; server preserves it |
| `name`      | Required                | Optional | Client content, server-normalized/validated  |
| `emoji`     | Required                | Optional | Client content, server-validated             |
| `createdAt` | Rejected                | Rejected | Server-managed, immutable                    |
| `updatedAt` | Rejected                | Rejected | Server-managed                               |

No server-generated UUID fallback is proposed: requiring the ID makes client ownership of identity explicit.

### Timestamp conventions

- API strings: UTC ISO 8601 with milliseconds and `Z`.
- Example: `2026-12-31T10:15:30.123Z`.
- On create, both timestamps are identical.
- A content-changing PATCH advances `updatedAt`.
- A normalized no-op PATCH returns the existing record without changing timestamps.
- Remote timestamps are independent of existing local timestamps.

**Future synchronization must explicitly resolve timestamp authority.** This milestone neither imports local creation times nor defines conflict resolution.

### Coordination gate

Approve the following before implementation:

1. UUID v4 requirement and canonical lowercase representation.
2. Required client ID on POST.
3. Server-owned remote timestamps.
4. Existing name and ordering rules.
5. Emoji storage bound described below.
6. No-op PATCH and idempotent DELETE semantics.
7. Error envelope.

No frontend feature component, persistence, or state-management change is needed.

## 5. Prisma schema and MySQL strategy

### Proposed logical model

| Field       | Prisma / MySQL representation | Constraints                                                       |
| ----------- | ----------------------------- | ----------------------------------------------------------------- |
| `id`        | `String @db.Char(36)`         | Primary key, required, no generated default                       |
| `name`      | `String @db.VarChar(80)`      | Required; not unique                                              |
| `emoji`     | `String @db.VarChar(64)`      | Required; proposed shared 64-code-point bound                     |
| `createdAt` | `DateTime @db.DateTime(3)`    | Required; create default                                          |
| `updatedAt` | `DateTime @db.DateTime(3)`    | Required; Prisma update behavior plus explicit service assignment |

**Proposed physical naming:** `journals`, `created_at`, `updated_at`, using Prisma mapping attributes while retaining camelCase application fields.

No existing domain-table convention exists; this is a documented proposal rather than an established repository rule.

### UUID storage

Use textual UUIDs rather than `BINARY(16)`:

- Direct correspondence with client/API identifiers.
- No encoding layer.
- Easier inspection and debugging.
- More storage than binary UUIDs, acceptable for this scope.

Validate UUID v4 syntax and normalize hexadecimal casing to lowercase. Do not generate replacement IDs or upsert duplicate creates.

### Unicode and emoji

Use MySQL `utf8mb4` explicitly for the table and database.

- Name length is counted in Unicode code points, not JavaScript UTF-16 units.
- Preserve accents, casing, internal spaces, variation selectors, skin tones, flags, and ZWJ sequences.
- Do not normalize emoji or replace them with catalogue IDs.
- Reuse the current shared validator, not a single-code-point regex or picker dependency.

**Approval required:** current shared emoji validation has no length maximum. A finite `VARCHAR(64)` introduces a new bound.

Recommendation:

- Add `JOURNAL_EMOJI_MAX_CODE_POINTS = 64` and enforce it in shared validation.
- Verify representative existing frontend emoji sequences remain valid.
- Add shared tests and document the new limit.

This is a contract extension and must not be introduced silently. If rejected, choose a text-storage policy and explicitly document its finite storage/request limits before implementation.

### Constraints and indexes

- Primary key on `id`.
- All five columns non-null.
- No unique name constraint.
- Composite index supporting `created_at DESC, id ASC`.
- Explicit `utf8mb4` table settings in reviewed migration SQL.
- Database length and non-null constraints supplement application validation; the database does not duplicate the full Unicode validator.

Use strict SQL mode so overlength direct database writes do not silently truncate.

### Timestamps and UTC

- Store `DATETIME(3)` values interpreted as UTC.
- Set local/CI MySQL default timezone to `+00:00`.
- Configure the selected adapter’s supported UTC handling explicitly.
- Map dates with `toISOString()`.

The service supplies one server timestamp for both create fields. For actual updates, assign a timestamp later than the previous value, including multiple writes within one millisecond.

Prisma defaults/`@updatedAt` are safeguards, not a promise that arbitrary external SQL writes follow application semantics.

Verify UTC round trips under a non-UTC API process timezone.

### Temporary ownership

All rows belong to one **unowned development/test dataset**.

There is:

- No implicit current user.
- No user ID column.
- No authorization claim.
- No support for meaningful multi-user privacy.

### Future ownership

Authentication will require a database migration:

1. Introduce the approved user model.
2. Add and index a Journal ownership foreign key.
3. Establish an explicit disposition for existing unowned rows.
4. Enforce required ownership and authorization once data is resolved.

Do not automatically assign this milestone’s rows to the first registered user.

Preserve existing Journal UUIDs. Future synchronization must not overwrite an existing row merely because a client presents its ID; identity matching and ownership checks will both be required.

## 6. Database development and migration workflow

### Local setup

Continue native MySQL 8.4 LTS; do not introduce Docker as a local prerequisite.

Document separate roles:

| Role             | Scope                                                                  |
| ---------------- | ---------------------------------------------------------------------- |
| Runtime user     | SELECT, INSERT, UPDATE, DELETE on the dedicated development database   |
| Migration user   | Required DDL privileges on development and a dedicated shadow database |
| Test provisioner | Creation/removal of restricted test databases only                     |

The current SELECT-only example account cannot perform CRUD or migrations and must be updated deliberately.

Do not run the API with administrator credentials.

### Configuration

| Variable                            | Purpose                                                       |
| ----------------------------------- | ------------------------------------------------------------- |
| `ENABLE_JOURNAL_CRUD`               | Strict boolean string; defaults to `false`                    |
| `DATABASE_URL`                      | Runtime connection; required when CRUD is enabled             |
| `MIGRATION_DATABASE_URL`            | Optional explicit migration-credential override               |
| `SHADOW_DATABASE_URL`               | Dedicated shadow database for `migrate dev`                   |
| `TEST_DATABASE_URL`                 | Dedicated test target; never inferred from development `.env` |
| Existing `HOST`, `PORT`, `NODE_ENV` | Preserved and extended with security checks                   |

Reuse URL-validation logic between runtime and Prisma configuration where practical. Do not log URLs.

### Commands to add

Proposed root/workspace commands:

| Command             | Purpose                                                            |
| ------------------- | ------------------------------------------------------------------ |
| `db:generate`       | Generate Prisma client                                             |
| `db:migrate:dev`    | Create/apply local migrations using dedicated shadow configuration |
| `db:migrate:deploy` | Apply committed migrations                                         |
| `db:migrate:status` | Inspect migration state                                            |
| `test:api:db`       | Explicit real-MySQL integration suite                              |
| `test:api:e2e:db`   | Explicit real-MySQL HTTP/restart suite                             |

Preserve `db:validate`, `db:check`, and existing database-free test commands.

### Migration lifecycle

1. Provision dedicated empty development and shadow databases.
2. Add the Prisma model and generator.
3. Generate the initial migration without applying it automatically.
4. Review SQL, lengths, index, collation, defaults, and naming.
5. Apply locally.
6. Verify migration status and connectivity.
7. Commit schema and migration SQL, not generated client output.

No `db push`, migration-on-startup, automatic reset, or seed data.

### Prisma 7 integration

Add matching compatible versions of:

- `@prisma/client`.
- The official MySQL-compatible adapter supported by the installed Prisma 7 release, expected to be `@prisma/adapter-mariadb`.
- Required driver dependencies only where not supplied by that adapter.

Use the current generator’s explicit output path and CommonJS-compatible configuration. Verify generated-client layout against the current Nest build and Jest configuration before extending feature code.

Client generation must work without connecting to MySQL. If Prisma configuration requires a URL during generation, use an explicitly non-secret placeholder—not a runtime database requirement.

## 7. REST API contracts

All routes use the existing `/api` prefix. There is no new version prefix or success envelope.

All successful Journal bodies contain exactly the shared five fields.

### Endpoint matrix

| Endpoint                   | Request                      | Success                                 | Database operation                    |
| -------------------------- | ---------------------------- | --------------------------------------- | ------------------------------------- |
| `GET /api/journals`        | No body or query parameters  | `200 Journal[]`; empty array when empty | `findMany`, ordered                   |
| `GET /api/journals/:id`    | Valid UUID v4 path parameter | `200 Journal`                           | `findUnique`                          |
| `POST /api/journals`       | `{ id, name, emoji }`        | `201 Journal`; `Location` header        | `create`                              |
| `PATCH /api/journals/:id`  | One or both mutable fields   | `200 Journal`                           | Transactional read/conditional update |
| `DELETE /api/journals/:id` | No body                      | `204`, no body                          | Delete by unique ID                   |

No query parameters are supported initially; reject unexpected ones instead of silently implying filtering or pagination.

### Creation

- Require all three client fields.
- Trim and validate name.
- Validate and preserve emoji.
- Reject timestamps and unknown fields.
- Return `409 JOURNAL_ALREADY_EXISTS` for duplicate ID.
- Never overwrite an existing row, even if submitted content matches.
- Generate identical server-managed creation/modification timestamps.

Tests: valid creation, exact ID preservation, normalization, Unicode, duplicate ID, missing fields, wrong types, immutable fields, timestamps, response shape, and `Location`.

### Retrieval

Collection ordering:

1. `createdAt` descending.
2. Canonical lowercase `id` ascending.

Editing does not reorder the collection.

Single retrieval:

- Invalid UUID → `400`.
- Unknown valid UUID → `404 JOURNAL_NOT_FOUND`.

Tests: empty/populated lists, deterministic ties, unchanged ordering after edits, existing/missing records, invalid ID, UTC response mapping.

### Partial update

- Only `name` and `emoji`.
- At least one allowed field must be present.
- Reject `null`, arrays, primitives, `{}`, unknown fields, and immutable fields.
- Validate only submitted fields; merge with current content.
- No-op updates preserve `updatedAt`.
- Unknown valid UUID → `404`.
- Content changes preserve ID and creation time and advance modification time.

Use a short serializable transaction with bounded retries for write conflicts. This supports reliable no-op detection and prevents concurrent disjoint patches from silently reverting each other.

No version field, ETag, or cross-device conflict mechanism is added.

Tests: each field alone, both together, normalized no-op, invalid shapes, missing row, immutable fields, timestamp advancement, concurrent updates, bounded retry handling.

### Deletion

**Recommended:** idempotent `204`, including an already absent valid UUID, matching current local repository semantics.

- Invalid UUID → `400`.
- Database failure → `503` or sanitized `500`.
- No response body.
- No tombstone.

Tests: existing row deleted, repeated deletion, missing row, malformed ID, empty body, subsequent GET returning `404`.

Future entry deletion must be designed with entry persistence; no cascade implementation is added now.

## 8. Validation and error handling

### Validation mechanism

No `class-validator` or `class-transformer` dependency is currently installed.

**Recommendation:** use focused Nest pipes with the existing pure shared validators.

For this small contract, that avoids duplicate Unicode rules and additional dependencies. DTO interfaces/classes provide compile-time structure; pipes validate runtime input before the controller receives it.

If decorator-based validation is preferred during approval, it should delegate Unicode rules to the same shared helpers.

### Rules

| Input                  | Rule                                                                                                |
| ---------------------- | --------------------------------------------------------------------------------------------------- |
| ID                     | Hyphenated UUID v4; canonical lowercase storage/output                                              |
| Name                   | String; trim; 1–80 Unicode code points; reuse current shared control/single-line checks             |
| Emoji                  | String; required; one grapheme satisfying existing shared validator; proposed 64-code-point maximum |
| Unknown fields         | Reject                                                                                              |
| Timestamps in requests | Reject                                                                                              |
| PATCH                  | Nonempty plain object; permitted fields only; no `null`                                             |
| JSON                   | Reject malformed JSON; enforce documented finite body-size limit                                    |

Preserve current name-validator behavior exactly unless a discrepancy is explicitly approved. Do not silently add Unicode normalization, case folding, or name uniqueness.

### Error envelope

Proposed shared shape:

```json
{
  "statusCode": 400,
  "code": "VALIDATION_FAILED",
  "message": "Request validation failed.",
  "errors": [
    {
      "field": "name",
      "code": "required"
    }
  ]
}
```

`errors` is optional and contains only field names and stable rule codes—not rejected values.

| Condition                               | Status | Code                                  |
| --------------------------------------- | ------ | ------------------------------------- |
| Invalid request/ID/JSON                 | 400    | `VALIDATION_FAILED` or `INVALID_JSON` |
| Unsupported request media type          | 415    | `UNSUPPORTED_MEDIA_TYPE`              |
| Oversized body                          | 413    | `PAYLOAD_TOO_LARGE`                   |
| Missing retrieved/updated journal       | 404    | `JOURNAL_NOT_FOUND`                   |
| Duplicate primary key                   | 409    | `JOURNAL_ALREADY_EXISTS`              |
| Database unavailable/pool exhausted     | 503    | `PERSISTENCE_UNAVAILABLE`             |
| Exhausted transient transaction retries | 503    | `PERSISTENCE_UNAVAILABLE`             |
| Unexpected error/invariant violation    | 500    | `INTERNAL_ERROR`                      |

Translate relevant Prisma errors by structured error type/code, not text matching.

A database length/null failure after successful application validation indicates a bug or schema mismatch: return sanitized `500`, not misleading field feedback.

Keep the filter scoped to Journal routes so existing health and unrelated routing behavior are not needlessly changed. Include parser-level failures for Journal URLs in HTTP tests.

## 9. Security and environment restrictions

### Fail-closed configuration

| Configuration                           | Behavior                                                           |
| --------------------------------------- | ------------------------------------------------------------------ |
| Flag absent or `false`                  | No Journal routes or Prisma runtime connection                     |
| Explicit development/test + flag `true` | Enable only with valid database configuration and loopback binding |
| Production + flag `false`               | Health-only API; Journal routes return `404`                       |
| Production + flag `true`                | Reject startup                                                     |
| Invalid flag value                      | Reject startup                                                     |
| Flag `true` without explicit `NODE_ENV` | Reject startup                                                     |
| Flag `true` with non-loopback `HOST`    | Reject startup                                                     |

Requiring explicit `NODE_ENV` for opt-in prevents the existing development default from accidentally authorizing CRUD.

Accepted enabled hosts should be an explicit loopback allowlist such as `localhost`, `127.0.0.1`, and `::1`; no DNS-based inference.

### Additional safeguards

- Defense-in-depth guard rejects Journal access outside approved environments.
- Keep CORS disabled.
- Require JSON for mutation bodies.
- Do not enable public tunnels, reverse proxies, port forwarding, or public deployment of this development feature.
- Use synthetic journal data in automated tests.
- Do not log payloads, raw SQL parameters, credentials, or raw Prisma exception objects.
- Sanitize startup and runtime persistence errors.

**Limitation:** localhost binding cannot prevent an independently configured public reverse proxy from forwarding traffic. Deployment/network restrictions remain necessary; CORS is not authorization.

### Prerequisites for production remote persistence

Before replacing this restriction in a future milestone:

- Authentication and account lifecycle.
- Ownership migration and per-operation authorization.
- Cross-user isolation tests.
- HTTPS and secure deployment/network policy.
- Appropriate database credentials, transport security, and secret management.
- Abuse controls and operational monitoring.
- Privacy, retention, backup/recovery, and deletion policies.

None is implemented in 2B.

## 10. Dependency-ordered implementation tasks

The tasks below define the approved implementation sequence.

### T1 — Approve contracts and security policy · Small

- **Objective:** resolve decisions before code.
- **Dependencies:** review of this plan.
- **Expected changes:** approved decisions covering emoji bound, UUIDs, timestamps, DELETE, error structure, and environment policy.
- **Acceptance:** no unresolved contract/schema conflict.
- **Tests:** planning review only; implementation fixtures specified.

### T2 — Extend existing shared contracts · Medium

- **Objective:** establish API types without framework coupling.
- **Dependencies:** T1.
- **Expected changes:** API request/response/error types, UUID helper if shared, approved emoji bound, package exports and tests.
- **Acceptance:** baseline `Journal` unchanged; `JournalChanges` not reused for PATCH; both module formats work.
- **Tests:** type/import smoke tests, validation boundaries, compound emoji, representative existing inputs.

### T3 — Implement configuration and fail-closed composition · Medium

- **Objective:** safely opt into the feature while preserving database-free startup.
- **Dependencies:** T1.
- **Expected changes:** validated flag/database configuration, conditional modules, defense guard, environment example.
- **Acceptance:** production cannot enable CRUD; disabled mode has no database dependency.
- **Tests:** complete environment matrix, `.env` precedence/path behavior, loopback restrictions, module/route absence.

### T4 — Establish schema and migration workflow · Medium

- **Objective:** create reproducible MySQL persistence.
- **Dependencies:** T1–T2.
- **Expected changes:** model, generator, reviewed initial migration, scoped provisioning guidance, migration scripts.
- **Acceptance:** empty MySQL 8.4 database migrates successfully; names, lengths, collation, and index verified.
- **Tests:** fresh migration, repeated deploy, schema inspection, primary key/null/length constraints.

### T5 — Add Prisma runtime lifecycle and build integration · Medium

- **Objective:** provide one managed client/pool.
- **Dependencies:** T3–T4.
- **Expected changes:** matching client/adapter dependencies, Prisma service/module, client generation and build ordering.
- **Acceptance:** enabled mode connects; disabled mode does not; shutdown releases resources.
- **Tests:** lifecycle unit tests, real connectivity, failed startup, generated-client build/Jest smoke tests.

### T6 — Implement Journal application behavior · Medium

- **Objective:** implement persistence and domain semantics.
- **Dependencies:** T2, T5.
- **Expected changes:** service CRUD, response mapper, clock seam, no-op updates, bounded transaction retries, persistence-error mapping.
- **Acceptance:** immutable identity/creation time; reliable timestamps; duplicates never overwrite; deterministic ordering.
- **Tests:** mocked Prisma unit coverage plus real-MySQL CRUD, concurrency, Unicode, timestamps, and constraints.

### T7 — Implement HTTP contracts and sanitized errors · Medium

- **Objective:** expose the five endpoints precisely.
- **Dependencies:** T3, T6.
- **Expected changes:** controller, DTOs, focused pipes, Journal error filter.
- **Acceptance:** documented bodies/statuses; unknown fields rejected; sensitive errors hidden.
- **Tests:** database-free HTTP validation/controller tests; malformed JSON, body limits, error envelopes, status/body/header assertions.

### T8 — Add isolated real-database test suites · Large

- **Objective:** verify actual persistence without risking other data.
- **Dependencies:** T4–T7.
- **Expected changes:** guarded test provisioning, dedicated Jest configurations, database integration and HTTP/restart suites.
- **Acceptance:** migrations and complete CRUD pass against real MySQL; unsafe targets refused before writes.
- **Tests:** Section 12, including isolation refusals, cleanup failures, restart persistence, and UTC round trips.

### T9 — Add database CI job and independent API commands · Medium

- **Objective:** make backend verification reproducible without the frontend.
- **Dependencies:** T5, T8.
- **Expected changes:** MySQL 8.4 service job, readiness checks, generation/migration/test steps, root commands.
- **Acceptance:** existing quality checks stay database-free; separate DB checks are enforced.
- **Tests:** fresh CI run, backend-only workflow, no-secret clean installation.

### T10 — Document and verify completion · Medium

- **Objective:** confirm the milestone meets its boundaries.
- **Dependencies:** T2–T9.
- **Expected changes:** API contract documentation, setup/security/testing instructions, verification record.
- **Acceptance:** Definition of Done met; no unsupported claims or out-of-scope work.
- **Tests:** full checks, clean-start walkthrough, CLI CRUD/restart verification, code review.

**Order:** T1 → T2/T3 → T4 → T5 → T6 → T7 → T8 → T9 → T10. Test fixtures and documentation should accompany each implementation task.

## 11. Expected file changes

Names are proposed; preserve existing style when implementing.

### Existing files

| Path                                      | Expected change                                      |
| ----------------------------------------- | ---------------------------------------------------- |
| `packages/domain/src/journal.ts`          | Approved validation additions only                   |
| `packages/domain/src/index.ts`            | Export API contracts                                 |
| `packages/domain/test/*.test.mjs`         | Contract and boundary coverage                       |
| `apps/api/package.json`                   | Domain/client/adapter dependencies; database scripts |
| `apps/api/src/config/environment.ts`      | Feature/database/security validation                 |
| `apps/api/src/config/environment.spec.ts` | Expanded matrix                                      |
| `apps/api/src/app.module.ts`              | Conditional feature composition                      |
| `apps/api/src/main.ts`                    | Use validated composition                            |
| `apps/api/src/setup.ts`                   | Necessary shared HTTP setup only                     |
| `apps/api/prisma/schema.prisma`           | Generator and Journal model                          |
| `apps/api/prisma.config.ts`               | Shared URL validation and migration/shadow selection |
| `apps/api/.env.example`                   | Disabled-by-default feature documentation            |
| `apps/api/test/health.e2e-spec.ts`        | Explicit disabled mode where needed                  |
| API Jest/TypeScript build configuration   | Generated-client and suite boundaries if necessary   |
| Root `package.json`                       | Backend-only orchestration and generation ordering   |
| `package-lock.json`                       | Root-managed dependency updates                      |
| `.github/workflows/ci.yml`                | Separate MySQL job                                   |
| `README.md`, `docs/development.md`        | Accurate startup/database/security instructions      |

The existing e2e matcher includes all `*.e2e-spec.ts` under `test`; database-backed suites must use a separate directory/configuration or explicit exclusion so they do not enter the ordinary database-free command.

### New files

```text
packages/domain/src/journal-api.ts

apps/api/src/config/database-url.ts
apps/api/src/prisma/
  prisma.module.ts
  prisma.service.ts
  prisma.service.spec.ts

apps/api/src/journals/
  journals.module.ts
  journals.controller.ts
  journals.controller.spec.ts
  journals.service.ts
  journals.service.spec.ts
  journal-response.mapper.ts
  journal-response.mapper.spec.ts
  journal-request.pipe.ts
  journal-request.pipe.spec.ts
  journal-exception.filter.ts
  journal-environment.guard.ts
  dto/
    create-journal.dto.ts
    update-journal.dto.ts

apps/api/prisma/migrations/
  migration_lock.toml
  <timestamp>_create_journals/migration.sql

apps/api/test/database/
  test-database.ts
  prisma.integration-spec.ts
  journals.integration-spec.ts
  journals.http-db-spec.ts
  journals.restart-db-spec.ts
  database-safety.spec.ts

apps/api/test/jest-database.config.cjs
apps/api/test/jest-database-e2e.config.cjs

docs/journal-api.md
```

Generated Prisma output belongs under the already ignored `apps/api/generated/` path. Its exact layout must preserve the existing compiled API entry point or deliberately update and test that script.

No `apps/mobile` changes are planned.

## 12. Testing strategy

### A. Shared-domain tests

Extend existing Node tests:

- Name normalization and 80/81-code-point boundaries.
- Current control-character behavior.
- Emoji families, skin tones, flags, keycaps, variation selectors.
- Rejection of multiple graphemes and non-emoji text.
- Approved emoji length boundaries.
- ESM and CommonJS imports.
- Request types exclude server-managed timestamps.

### B. Unit and database-free HTTP tests

Use existing Jest/Supertest infrastructure:

- Service operations and Prisma argument shapes.
- Response mapping and UTC serialization.
- Timestamp equality, advancement, and no-op preservation.
- Error translation and redaction.
- DTO/pipe runtime validation.
- Controller status/header/body behavior.
- Production restriction matrix.
- Disabled mode starts with no database URL or server.
- Guards reject accidental production feature registration.

Use injected clocks and controlled promises rather than sleeps.

### C. Real MySQL integration tests

Verify:

- Connectivity through the actual adapter.
- Fresh migration and repeat `migrate deploy`.
- CRUD and UUID preservation.
- Duplicate primary key failure.
- Non-null and length constraints under strict SQL mode.
- Unicode and compound emoji byte-for-byte round trips.
- Millisecond precision and UTC behavior.
- Ordering ties.
- No-op updates.
- Concurrent disjoint patches and retry exhaustion.
- Deletion and repeated deletion.

Do not substitute SQLite or MariaDB for MySQL-specific acceptance.

### D. Real-database API E2E

Test the full production code path with synthetic data:

- Every endpoint and documented status.
- Invalid IDs/bodies/fields and malformed JSON.
- Duplicate creates.
- Missing GET/PATCH records.
- Partial updates and unchanged timestamps for no-ops.
- Server-owned timestamps.
- Error envelope and absence of database details.
- Production feature disablement and forbidden enablement.

For restart persistence:

1. Start a compiled API child process against the test database.
2. Create via HTTP.
3. Stop the process.
4. Start a fresh process against the same database.
5. Retrieve the same record.
6. Confirm deletion remains effective after another restart.

This proves process independence rather than merely reusing an in-memory Nest application.

### E. Database isolation and cleanup

- Require explicit `TEST_DATABASE_URL`; never fall back to `DATABASE_URL`.
- Refuse targets without a strict test-only database-name prefix.
- Validate host and user against the local/CI test policy.
- Reject known development/production target identities.
- Use a unique run database, for example `aurea_test_<random>`.
- Use a test account unable to access development databases.
- Run database suites serially initially.
- Apply migrations before tests.
- Clear only known tables in the validated test database between scenarios.
- Drop only the exact database created and recorded by the current run.
- On cleanup failure, report the leftover test database; never broaden deletion.

Test safety checks themselves must have negative tests. The shadow database must be distinct from runtime and test targets.

### F. CI

Preserve the current `Quality checks` job.

Add a backend database job with:

- Pinned MySQL 8.4 service and readiness check.
- Ephemeral CI-only credentials.
- `utf8mb4`, strict mode, UTC.
- Root `npm ci`.
- Shared-package build and Prisma generation.
- Committed migration deployment.
- Database integration and real HTTP/restart tests.
- API build.

A MySQL service container in GitHub Actions does not introduce a local Docker requirement.

Database tests should fail clearly when explicitly requested without configuration—not silently skip.

## 13. Acceptance criteria and Definition of Done

Milestone 2B is complete when:

- [ ] Native local MySQL setup and dedicated-user connectivity are verified.
- [ ] Initial migration applies cleanly to an empty database.
- [ ] Prisma client generation, build, and shutdown work.
- [ ] All five `/api/journals` endpoints work without the frontend.
- [ ] Client UUIDs are preserved.
- [ ] Journal responses retain exactly the baseline fields.
- [ ] Name and emoji validation are coordinated with the shared package.
- [ ] Timestamps are server-managed UTC strings with documented precision.
- [ ] No-op updates preserve timestamps; real updates advance them.
- [ ] Duplicate IDs cannot overwrite records.
- [ ] Ordering and missing-record semantics match the contract.
- [ ] Errors are stable and sanitized.
- [ ] CRUD is disabled by default and cannot be enabled in production.
- [ ] Disabled mode preserves database-free health/startup.
- [ ] Data persists across actual API process restarts.
- [ ] Real MySQL integration and API E2E tests pass.
- [ ] Test-target safety and cleanup are verified.
- [ ] Existing formatting, lint, typecheck, unit, build, and CI checks pass.
- [ ] API/setup/security documentation is current.
- [ ] No frontend integration, ownership, synchronization, entry, or other excluded feature is introduced.

Do not claim database or restart verification if prerequisites prevent those checks.

## 14. Risks, blockers, assumptions, and decisions

### Approval decisions

| Decision                  | Recommendation                                                                      |
| ------------------------- | ----------------------------------------------------------------------------------- |
| Emoji length              | Shared 64-code-point maximum with `VARCHAR(64)`                                     |
| POST identity             | Required UUID v4; preserve value, canonicalize casing                               |
| DELETE missing record     | `204`, idempotent                                                                   |
| Timestamp authority       | Server-owned for remote records                                                     |
| No-op PATCH               | Return unchanged record/timestamps                                                  |
| Validation implementation | Focused Nest pipes reusing shared helpers                                           |
| Persistence layering      | Service → Prisma directly                                                           |
| Feature security          | Explicit opt-in, explicit dev/test environment, loopback-only, production rejection |
| Database naming           | `journals` with snake_case timestamp columns                                        |
| Errors                    | Stable Journal-scoped envelope                                                      |

### Blockers and risks

1. **Plan approval is resolved.** The user approved the full plan, including the emoji bound.
2. **Emoji bound is resolved.** The approved 64-code-point shared bound is implemented.
3. **Persistent local migration accounts remain unverified.** Disposable MySQL verification does not provision or modify the developer's existing accounts.
4. **Existing database user is read-only.** CRUD/migration privileges require documented changes.
5. **Prisma 7 generation/adapter integration is new.** Verify CommonJS, build output, URL handling, and Jest early.
6. **Legacy API TypeScript module resolution may affect shared exports.** Confirm package consumption first; use a minimal API-only resolution adjustment if required, not a repository-wide ESM rewrite.
7. **Concurrent PATCH handling adds limited complexity.** Keep transactions short and retries bounded.
8. **Current emoji validation is structural, not a full Unicode catalogue.** Preserve this known behavior rather than adding a backend picker/catalogue.
9. **Anonymous development data has no owner.** Do not use valuable personal data or publicly expose the feature.
10. **Future ownership necessarily requires migration and data disposition.** UUID preservation does not solve authorization or synchronization.
11. **Unpaginated lists are acceptable only for this restricted milestone.** Reassess before production/account-scale use.
12. **GitHub required checks may need configuration outside repository files.** Add the new database check to branch protection/rulesets where applicable.

## 15. Suggested commit / PR breakdown

Keep tests alongside the behavior they verify.

1. **Contracts and security configuration**
   - Approved shared contracts.
   - Environment restrictions and conditional composition.
   - Configuration/security tests.

2. **MySQL schema and Prisma runtime**
   - Initial migration.
   - Client/adapter lifecycle.
   - Build/generation scripts.
   - Real connectivity/schema tests.

3. **Journal CRUD and HTTP contracts**
   - Service, controller, validation, mapping, errors.
   - Unit and HTTP tests.
   - Concurrent/no-op update coverage.

4. **Database E2E and CI**
   - Safe test isolation.
   - Real MySQL CRUD/restart suites.
   - Dedicated CI job.

5. **Documentation and final verification**
   - API contracts, setup, ownership/security limitations.
   - Clean-start verification record.
   - Final scope and quality review.

**Approval received:** the plan and all explicit decisions in Section 14, including the emoji length bound and fail-closed environment policy.

## 16. Implementation notes and verification

- Implemented the existing shared package's API contracts and approved emoji bound without modifying frontend components, IndexedDB, or UI state.
- Added conditional Journal/Prisma modules, request pipes, explicit response mapping, serializable PATCH behavior, and sanitized errors.
- Used Prisma 7's `prisma-client` generator with CommonJS output. Generated TypeScript is compiled alongside API source, so compiled startup is now `dist/src/main.js`; scripts and documentation are updated.
- Added the initial migration, explicit migration/generation commands, real-MySQL suites, and a separate CI database job.
- Fresh MySQL 8.4 authentication required the official driver's loopback-only authentication-key retrieval option. No remote transport-security policy is introduced.
- Real adapter testing identified Prisma 7's `P2039` wrapper for native pool/connection failures; handling matches structured native codes, with a regression test, instead of treating every adapter failure as unavailable.
- An actual unavailable-connection test also showed that Prisma can initialize its pool lazily. Enabled startup now executes `SELECT 1` and closes the pool on readiness failure; both unit and real-adapter regression tests cover this.
- Local database verification uses a disposable native MySQL 8.4 instance on a separate loopback port, random restricted test credentials, and fresh databases. The existing MySQL instance, development database, local `.env`, and accounts are not modified. The existing read-only `db:check` succeeds.
- GitHub-hosted CI itself and persistent development/migration account provisioning are not claimed verified by local disposable-instance tests. To enable the feature on the existing development database, follow `docs/journal-api.md` to inspect/provision scoped grants, apply the migration, and explicitly opt in; the local `.env` remains untouched.

### Verification results — 2026-12-31

- Formatting, repository lint, repository typechecks, and production builds passed. The pre-existing frontend initial-bundle budget warning remains visible; budgets were not increased.
- Shared-domain tests: **5 passed**; frontend unit tests: **40 passed**; final API unit tests: **99 passed**; database-free API HTTP tests: **14 passed**.
- Real native MySQL 8.4.13 integration/outage tests: **12 passed**. Real-MySQL API and compiled-process restart tests: **8 passed**. These include repeat migration deployment, database constraints, UUID preservation, timestamps, Unicode, concurrency, missing records, duplicate IDs, and actual connection failures.
- Frontend browser E2E: **12 passed on rerun**. The first run encountered a duplicate Ionic delete-confirmation dialog timing failure in the existing frontend suite. No frontend implementation/test files were changed, and that initial failure is not hidden. Production offline/localization E2E: **2 passed**.
- A fresh isolated copy, without dependencies, build output, generated client, or local `.env`, passed `npm ci`, API typecheck/unit/HTTP tests, API build, and Prisma validation with a non-secret placeholder URL. This also verified that empty optional migration/shadow overrides do not replace a valid database URL.
- `npm audit --omit=dev` reported **zero runtime vulnerabilities**. Development-tool advisories/deprecation/install-script warnings remain; no forced dependency upgrades or overrides were applied.
- Review covered the uncommitted milestone changes on base `fcda082` for correctness, simplicity, architecture, privacy/security, and performance. As a mutation check, inverting the CRUD opt-in condition caused **16 configuration test failures**; the condition was restored and final suites passed.
- `git diff --check` passed, generated files remain ignored, and no `apps/mobile` files were changed. Temporary MySQL/test-copy resources were stopped and removed. The existing MySQL instance and its databases/accounts were not modified.
