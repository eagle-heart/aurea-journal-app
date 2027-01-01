# Journal REST API — Milestone 2B

The Nest API persists Journals in MySQL independently of Angular, Ionic, and IndexedDB. This is a **development/test-only capability**, not an account, backup, synchronization, or production service. Browser Journal CRUD remains local and does not call these endpoints.

## Security boundary

- `ENABLE_JOURNAL_CRUD` defaults to `false`: no Journal controllers or Prisma providers are registered.
- Enabling it requires explicitly setting `NODE_ENV=development` or `NODE_ENV=test`, a valid database URL, and `HOST=localhost`, `127.0.0.1`, or `::1`.
- Production rejects `ENABLE_JOURNAL_CRUD=true` at startup. Production with CRUD disabled serves liveness, not journals.
- A controller guard repeats the environment restriction in case the feature module is registered incorrectly.
- CORS is disabled. JSON mutation bodies are required; JSON bodies are limited to 16 KiB.
- Do not forward these endpoints through a public proxy, tunnel, port forward, or deployment. Localhost binding cannot protect against an independently configured proxy. CORS is not authentication.
- Use synthetic development/test data. Payloads, SQL parameters, and raw database errors are not logged. Keep credentials in ignored local files or exported environment variables, never in frontend configuration or Git.

All records are temporarily unowned and visible to any caller who can reach the enabled local API. Before production remote persistence, implement authentication, ownership and per-operation authorization, cross-user isolation tests, HTTPS, secure database access/secrets, abuse controls, and privacy/retention/backup/deletion policies.

## Shared contract

`@aurea/domain` owns the framework-independent `Journal`, `CreateJournalRequest`, `UpdateJournalRequest`, `JournalResponse`, `JournalApiError`, and validation helpers. Nest DTOs/pipes live in the API; Prisma types never cross the HTTP boundary.

```typescript
interface Journal {
  id: string;
  name: string;
  emoji: string;
  createdAt: string;
  updatedAt: string;
}
```

- ID: required client-generated UUID v4; uppercase input is accepted and canonicalized to lowercase. IDs are never replaced.
- Name: trim surrounding whitespace; 1–80 Unicode code points; single line; reject controls/format characters using the existing shared validator. Preserve accents, casing, and internal spaces. Duplicate names are allowed.
- Emoji: required; one grapheme satisfying the shared structural validator; maximum **64 Unicode code points**, not UTF-16 units. Preserve compound emoji, flags, skin tones, keycaps, variation selectors, and ZWJ sequences. Validation is not a full Unicode emoji catalogue.
- Timestamps: server-managed UTC ISO 8601 strings with millisecond precision, e.g. `2026-12-31T10:15:30.123Z`. Equal on creation. A committed content change advances `updatedAt`; normalized no-op PATCH does not. ID and `createdAt` are immutable.
- Client-supplied timestamps and unexpected fields are rejected, not stripped.
- `JournalChanges` is the existing local persistence contract and includes `updatedAt`; it is **not** a REST PATCH type.

Local and remote timestamps are separate authorities. This milestone does not import local timestamps, synchronize records, or resolve conflicts.

## HTTP endpoints

There is an existing `/api` prefix and no version prefix or success envelope.

| Method | Path                | Request                                                 | Success                                            |
| ------ | ------------------- | ------------------------------------------------------- | -------------------------------------------------- |
| GET    | `/api/journals`     | No body/query parameters                                | `200 Journal[]`; empty list is `[]`                |
| GET    | `/api/journals/:id` | UUID v4                                                 | `200 Journal`; missing record `404`                |
| POST   | `/api/journals`     | `{ "id": "<uuid-v4>", "name": "Daily", "emoji": "📓" }` | `201 Journal`, `Location: /api/journals/<id>`      |
| PATCH  | `/api/journals/:id` | `{ "name": "Updated" }`, `{ "emoji": "🇪🇸" }`, or both   | `200 Journal`; missing record `404`                |
| DELETE | `/api/journals/:id` | No body                                                 | `204`, no body, including an already absent record |

List order is `createdAt` descending, then canonical ID ascending. Edits do not reorder the collection. Query parameters are unsupported and rejected.

POST is insert-only: a duplicate ID returns `409` even if content matches; it never overwrites. PATCH rejects empty objects, `null`, arrays, primitives, immutable fields, and invalid submitted values. It cannot create a missing record. DELETE is permanent and idempotent. No entries or tombstones exist.

### Errors

```json
{
  "statusCode": 400,
  "code": "VALIDATION_FAILED",
  "message": "Request validation failed.",
  "errors": [{ "field": "name", "code": "required" }]
}
```

`errors` is optional and contains only safe field/rule codes, never rejected values or arbitrary unexpected field names.

| Status | Code                      | Meaning                                                                    |
| ------ | ------------------------- | -------------------------------------------------------------------------- |
| 400    | `VALIDATION_FAILED`       | Invalid field, ID, PATCH, query, or unsupported request body               |
| 400    | `INVALID_JSON`            | Malformed JSON                                                             |
| 404    | `JOURNAL_NOT_FOUND`       | Missing journal on GET/PATCH                                               |
| 404    | `NOT_FOUND`               | Route unavailable/disabled                                                 |
| 409    | `JOURNAL_ALREADY_EXISTS`  | Duplicate ID                                                               |
| 413    | `PAYLOAD_TOO_LARGE`       | JSON body exceeds 16 KiB                                                   |
| 415    | `UNSUPPORTED_MEDIA_TYPE`  | Mutation did not use JSON                                                  |
| 503    | `PERSISTENCE_UNAVAILABLE` | Known connectivity/pool failure or exhausted transient transaction retries |
| 500    | `INTERNAL_ERROR`          | Unexpected failure, including a schema/invariant mismatch                  |

Responses do not expose SQL, credentials, stack traces, or Prisma details. The exception filter formats Journal URLs, including parser failures, without changing unrelated health errors. Unknown routes retain ordinary Nest semantics outside this feature.

## Local MySQL setup

Use the native MySQL **8.4 LTS** instructions in [development.md](development.md); inspect an existing installation rather than replacing it. Keep strict SQL mode enabled and configure the server default timezone to `+00:00`. The Prisma adapter uses `utf8mb4` and UTC explicitly. Application timestamps are stored as UTC `DATETIME(3)` values.

For fresh loopback connections using MySQL 8.4's `caching_sha2_password`, the driver permits authentication-key retrieval only for explicit loopback database hosts. It does not enable that option for remote hosts. This local setup is not a production transport-security configuration; remote deployment requires a separately reviewed TLS policy.

As a local administrator, provision only dedicated databases and scoped users. These are templates: replace passwords locally and do not put real passwords in shared terminal history.

```sql
CREATE DATABASE aurea_development CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE aurea_shadow CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'aurea_dev'@'127.0.0.1' IDENTIFIED BY 'replace-local-runtime-password';
GRANT SELECT, INSERT, UPDATE, DELETE ON aurea_development.* TO 'aurea_dev'@'127.0.0.1';
CREATE USER 'aurea_migrate'@'127.0.0.1' IDENTIFIED BY 'replace-local-migration-password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, INDEX, REFERENCES
  ON aurea_development.* TO 'aurea_migrate'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, INDEX, REFERENCES
  ON aurea_shadow.* TO 'aurea_migrate'@'127.0.0.1';
```

If accounts/databases already exist, inspect their grants and data before changing anything. Do not recreate, reset, or drop an existing development database. The former SELECT-only runtime user needs the additional CRUD grants. Never use an administrator account for API runtime.

Configure `apps/api/.env` from `.env.example`:

```dotenv
NODE_ENV=development
HOST=localhost
PORT=3000
ENABLE_JOURNAL_CRUD=true
DATABASE_URL="mysql://aurea_dev:replace-local-runtime-password@127.0.0.1:3306/aurea_development"
MIGRATION_DATABASE_URL="mysql://aurea_migrate:replace-local-migration-password@127.0.0.1:3306/aurea_development"
SHADOW_DATABASE_URL="mysql://aurea_migrate:replace-local-migration-password@127.0.0.1:3306/aurea_shadow"
```

URL-encode password characters. URLs require a username, host, and alphanumeric/underscore database name; connection query parameters are unsupported, so they cannot silently change adapter behavior. Exported variables take precedence. Tests ignore local `.env`.

From the root:

```sh
npm run db:generate
npm run db:validate
npm run db:migrate:deploy
npm run db:migrate:status
npm run db:check
npm run dev:api
```

The initial committed migration creates only `journals` and its primary key/composite ordering index. No seeds, unique-name constraint, user table, or speculative sync fields are added. Prisma's migration-history table is infrastructure, not a product model.

`db:migrate:deploy` applies committed migrations; it does not need a shadow database. For future changes, use `npm run db:migrate:dev --workspace @aurea/api -- --name <change_name> --create-only`, review SQL, then apply deliberately. `migrate dev` requires the separate shadow URL and scoped migration credentials. The shadow database must not be the runtime or test database.

The Prisma CLI uses `MIGRATION_DATABASE_URL` when supplied, otherwise `DATABASE_URL`. API runtime uses only `DATABASE_URL`. `db:check` remains the explicit read-only `SELECT 1` tool against the CLI-selected datasource. To check runtime credentials specifically, invoke it without the migration override.

No migrations run during startup. With CRUD enabled, startup connects and executes a read-only `SELECT 1` readiness probe; adapter/pool construction alone is not sufficient. A failure closes the pool and aborts startup without exposing connection details. There is no memory fallback. With CRUD disabled, no database is required and `/api/health` remains process liveness, not readiness.

Generation uses a non-secret placeholder URL and does not contact MySQL or load local `.env`. API build/typecheck/test/dev commands prepare the shared package and generated client. Compiled startup is `npm start --workspace @aurea/api`, using `dist/src/main.js`; generated code is compiled alongside source and is not committed.

## Database test isolation

Ordinary unit tests and `npm run test:api:e2e` use no MySQL. Explicit database suites require an exported `TEST_DATABASE_URL` and never infer it from development `.env` or `DATABASE_URL`.

Provision a separate restricted local test user as administrator:

```sql
CREATE USER 'aurea_test'@'127.0.0.1' IDENTIFIED BY 'replace-local-test-password';
GRANT ALL PRIVILEGES ON `aurea\_test\_%`.* TO 'aurea_test'@'127.0.0.1';
```

The escaped underscores are intentional MySQL grant-pattern literals. This grants access only to the `aurea_test_` prefix, not to development or production databases. Do not grant global privileges or `GRANT OPTION`. This policy assumes standard `partial_revokes=OFF`; verify grants if local grant semantics have been customized.

Set the connection in a private local terminal without sharing the real password:

```sh
export TEST_DATABASE_URL='mysql://aurea_test:replace-local-test-password@127.0.0.1:3306/aurea_test_control'
npm run test:api:db
npm run test:api:e2e:db
```

The URL's database name is a safety marker; it does not need to exist. The harness:

1. Requires loopback, an `aurea_test`-prefixed user, and an `aurea_test_` database name.
2. Refuses a target name matching exported runtime/migration/shadow settings.
3. Checks actual MySQL 8.4 and strict SQL mode.
4. Creates a fresh random `aurea_test_<random>` database for each suite.
5. Applies committed migrations before tests.
6. Clears only that database's Journal table between scenarios.
7. Closes clients and drops only the exact database created by that harness instance.

Tests run serially. Setup failure is an error, never a skipped success. A cleanup failure reports the exact leftover test database; inspect it before removing only that database. No broad reset/drop operation exists.

Integration tests cover migrations, constraints, CRUD, duplicate IDs, Unicode, timestamps, ordering, no-op updates, and concurrent disjoint patches. Real API tests exercise HTTP contracts. A compiled-process test restarts fresh API processes against the same isolated database and uses a non-UTC process timezone to verify UTC persistence and creation/update/deletion durability.

CI's separate `Backend MySQL checks` job uses an ephemeral MySQL 8.4 service and restricted test user. Existing quality checks remain database-free. Require both checks in GitHub branch protection/rulesets; repository files alone cannot enforce that setting.

## Architecture and future ownership

`JournalsController → JournalsService → PrismaService → MySQL`. A separate repository layer is not justified for one persistence implementation. Request pipes enforce shape/domain rules; the mapper emits only approved fields. Prisma lifecycle is application-scoped. PATCH uses short serializable transactions with at most three attempts for write conflicts, preventing disjoint changes from reverting each other; it is not synchronization or optimistic concurrency control.

Names map to `journals`, `created_at`, and `updated_at` in SQL. IDs use readable `CHAR(36)` rather than binary encoding. The table uses `utf8mb4`; application validation remains authoritative for grapheme/control rules. Prisma defaults and `@updatedAt` are not a guarantee for external SQL writes.

Authentication will require a migration adding the approved user relationship and ownership index, an explicit disposition of unowned development rows, then required ownership and authorization. Never assign all old rows to the first user automatically. Preserve client UUIDs, but never treat a matching UUID alone as permission to overwrite another user's data. Future entry deletion, timestamp reconciliation, and synchronization are separate work.

## Verification record

See [the milestone verification record](milestone-2b-backend-journal-crud-plan.md#verification-results--2026-12-31) for check results and limitations. A passing local disposable-instance test does not imply the developer's persistent runtime/migration accounts have been provisioned. Hosted CI and branch-protection configuration require verification on GitHub.
