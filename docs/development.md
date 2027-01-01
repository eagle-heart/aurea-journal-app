# Development

## Prerequisites and installation

Use Node.js **24.22.3** (`.nvmrc`) and npm **10 or newer**; verified with npm 11.19.1. With nvm, run `nvm install` and `nvm use` from the repository root. Chrome/Chromium is needed for Angular's existing Karma/Jasmine runner. Set `CHROME_BIN` to its executable if auto-detection fails.

```sh
npm ci
cp apps/api/.env.example apps/api/.env
```

There is one root lockfile. Do not install applications as separate projects or generate nested lockfiles. The lockfile selects Angular 22, Ionic 8, Capacitor 8, Nest 12, Prisma 7, and TypeScript 6 without configured peer-dependency overrides.

## Independent development servers

In two terminals, from the repository root:

```sh
npm run dev:mobile
```

```sh
npm run dev:api
```

Frontend: `http://localhost:4200`. `/` redirects to `/journals`, which lists local journals or shows the empty state. Create at `/journals/new`; edit at `/journals/:journalId/edit`. Unknown paths redirect to journals. `/settings` remains available. Journal CRUD does not call the API and works with Nest stopped.

API: `http://localhost:3000/api/health` returns `{"status":"ok"}`. This is process liveness, **not database readiness**. MySQL need not be installed or running. Shutdown hooks handle termination signals. No request-body or credential logging is configured.

The root `npm run dev:mobile` command builds the shared domain package before starting Angular. If starting the mobile workspace directly, first run `npm run build --workspace @aurea/domain`, then `npm start` in `apps/mobile`. The equivalent API command is `npm run start:dev` in `apps/api`. After building, `npm start --workspace @aurea/api` runs the compiled backend.

## Configuration boundaries

- API configuration loads **apps/api/.env** explicitly, both from root scripts and the API directory, in source and compiled execution. Exported process variables take precedence. Tests skip the local environment file.
- `HOST` defaults to `localhost`; `PORT` to `3000`; `NODE_ENV` to `development`. A blank host, non-integer/out-of-range port, or unsupported environment causes a clear startup error. Supported environments: `development`, `test`, `production`.
- `ENABLE_JOURNAL_CRUD=false` by default preserves database-free startup. Enabling it requires explicit development/test, a loopback host, and a valid `DATABASE_URL`; production cannot enable it. See [Journal API](journal-api.md) for all contracts and restrictions.
- `DATABASE_URL` is backend-only and optional when CRUD is disabled. Explicit database commands require a valid `mysql://` URL containing a user, host, and database. `MIGRATION_DATABASE_URL` can supply separate CLI credentials; `SHADOW_DATABASE_URL` is required for development migration creation. Never commit local `.env` files or use production credentials.
- Frontend public configuration lives in `apps/mobile/src/app/core/config/public-config.ts`, exposed as the typed `PUBLIC_CONFIG` injection token. Its default API base is `/api`. All frontend configuration ends up public; never add secrets there.
- Angular's development proxy forwards `/api/**` to `http://localhost:3000`. Changing the API port also requires changing `apps/mobile/proxy.conf.json`. This proxy is development-only; no production deployment routing is provided.

Verify integration without adding a backend-status feature:

```sh
curl --fail http://localhost:3000/api/health
curl --fail http://localhost:4200/api/health
```

Or run `fetch('/api/health').then(r => r.json()).then(console.log)` in the browser console.

### Native API addressing

No direct native API integration is enabled. Packaged web assets do not have the Angular dev proxy; `/api` alone is not a native server address. A physical device's `localhost` means the device, not your computer. A future native configuration must supply an explicit reachable API URL (for example, a development computer's LAN address), bind Nest to an appropriate interface, and consider firewall rules, HTTPS/ATS, and transport security. Before enabling cross-origin access, allow only the specific native origins needed (such as `capacitor://localhost`); do not use wildcard CORS. The API currently enables no cross-origin access. Never commit a permanent Capacitor `server.url`.

## Local persistence

`core/persistence/local-database.ts` owns the single Dexie database `aurea-journal`, version 2, with `metadata` and `journals` tables. Version 2 is an additive migration; existing metadata keys/values are retained. The injectable initializer creates `createdAt` once in a transaction before Angular bootstrap completes. Failures reject initialization and display an accessible startup alert; no in-memory fallback claims success. Enable browser storage and reload after resolving a failure. Do not clear site data if it contains anything important.

Inspect Application → IndexedDB in browser developer tools. Record the `createdAt` metadata, reload, and confirm it stays unchanged. Tests use fresh database names and fake IndexedDB, including reopening through a new owner and opening/write failure cases.

The production web build includes an Angular service worker that precaches the application shell, local fonts/assets, and English/Spanish emoji data. Offline reopening is supported only after one successful online installation/load and completion of asset caching; the first-ever visit cannot work offline. IndexedDB is not encryption, synchronization, backup, guaranteed durability, or protection against eviction. Browser storage can be cleared or evicted. Forced termination can lose unsaved editor changes; the app warns during ordinary navigation/reload but cannot guarantee an asynchronous final write. Cross-tab concurrent editing is not coordinated. Native/WKWebView durability remains unverified.

The database record contract lives in the framework-independent `@aurea/domain` workspace package. Names are trimmed and limited to 1–80 Unicode code points; duplicate names are allowed. New journals start with 📓 and can use the bundled emoji picker and suggestions. Edit autosaves after a short debounce. Deletion is permanent and requires confirmation.

Production output serves English at the site root and Spanish under `/es/`. Hosting must provide SPA deep-link fallback for both paths. Journal names are not translated. The bottom-bar Home and Discover destinations are intentionally unavailable in this milestone; Settings remains the existing route.

Local fonts, design assets, and emoji data are served from the app origin; the picker does not use its default CDN data source. Third-party license notices are in `apps/mobile/public/licenses/`.

## Capacitor (configuration only)

`apps/mobile/capacitor.config.ts` sets the app name to Aurea Journal and uses **temporary development identifier** `dev.aurea.journal`. Replace it with an approved identifier before native distribution. Core and CLI are matching 8.6.3 releases in the lockfile. `webDir` is `dist/mobile/browser`, the Angular output containing `index.html`.

```sh
npm run build --workspace @aurea/mobile
npm run cap:config
```

`npm run cap:sync` builds web assets then invokes Capacitor sync. No native platforms are installed, so this is not evidence of an iOS sync. `npm run cap:open:ios` is the future open convention and will fail until an iOS project exists. No Android or native plugins are added.

iOS scaffolding/simulator work is explicitly deferred. It requires full Xcode (not just Command Line Tools), a compatible simulator/runtime, selection via `xcode-select`, and later installation of a matching `@capacitor/ios`, `cap add ios`, `cap sync ios`, and `cap open ios` from `apps/mobile`. Select and verify the prerequisites when native work is authorized; do not treat the current configuration as a simulator-tested app.

## Native MySQL setup (optional unless enabling backend CRUD)

No local Docker requirement or seed data is introduced. The Journal model, committed migration, generated Prisma client, and runtime adapter are now implemented. Runtime database access occurs only when Journal CRUD is explicitly enabled. Follow the [Journal API setup](journal-api.md#local-mysql-setup) for scoped runtime/migration users, schema deployment, and security restrictions; never use `db push` or reset an existing database.

For a new local macOS installation, use Homebrew's MySQL 8.4 LTS formula. If another MySQL installation exists, check it first rather than replacing it:

```sh
brew list --versions mysql mysql@8.4
brew install mysql@8.4
brew services start mysql@8.4
export PATH="$(brew --prefix mysql@8.4)/bin:$PATH"
mysql_secure_installation
mysql -u root -p
```

As the local administrator, create a dedicated database and user. Replace the example password with a unique local password before executing; keep it out of Git and shared terminal history. The database must not already contain valuable data:

```sql
CREATE DATABASE aurea_development CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'aurea_dev'@'127.0.0.1' IDENTIFIED BY 'replace-with-local-password';
GRANT SELECT, INSERT, UPDATE, DELETE ON aurea_development.* TO 'aurea_dev'@'127.0.0.1';
```

The runtime user needs only CRUD privileges. Use separate scoped migration/shadow credentials as documented in the Journal API setup; do not grant global privileges or use the administrator account in `DATABASE_URL`. Set `DATABASE_URL` in `apps/api/.env` to match these credentials; URL-encode special characters in the password.

```sh
npm run db:validate
npm run db:check
```

Validation checks Prisma configuration/schema without contacting the database. The connectivity command executes **only `SELECT 1;`** via Prisma against the CLI-selected datasource, succeeds only if it connects/executes, and makes no schema changes. Both commands also work from `apps/api`. Missing connection configuration fails explicit database commands (and enabled CRUD startup), not disabled API startup. A server that is stopped or bad credentials cause `db:check` to exit nonzero. Apply committed migrations explicitly; no database provisioning or migration runs during API startup.

## Commands and tests

| Root command                            | Purpose                                                         |
| --------------------------------------- | --------------------------------------------------------------- |
| `npm run dev:mobile`                    | Browser frontend watcher                                        |
| `npm run dev:api`                       | Backend watcher                                                 |
| `npm run build`                         | Production web and API builds                                   |
| `npm run lint`                          | Both applications, including Angular templates                  |
| `npm run typecheck`                     | Angular development compile and strict API TypeScript check     |
| `npm run format:check`                  | Repository Prettier check                                       |
| `npm test`                              | Non-watch ChromeHeadless frontend tests and Jest API unit tests |
| `npm run test:api:e2e`                  | Supertest HTTP tests with no MySQL                              |
| `npm run e2e --workspace @aurea/mobile` | Playwright browser CRUD tests (install Chromium first)          |
| `npm run db:validate`                   | Prisma config/schema check, no connection                       |
| `npm run db:check`                      | Explicit, read-only database connectivity check                 |
| `npm run db:generate`                   | Generate Prisma client without MySQL or local credentials       |
| `npm run db:migrate:deploy`             | Apply committed migrations explicitly                           |
| `npm run db:migrate:dev`                | Create/apply local migrations with a dedicated shadow database  |
| `npm run db:migrate:status`             | Inspect configured migration state                              |
| `npm run test:api:db`                   | Explicit isolated real-MySQL integration tests                  |
| `npm run test:api:e2e:db`               | Real-MySQL HTTP and compiled-process restart tests              |
| `npm run cap:config`                    | Inspect resolved Capacitor configuration                        |
| `npm run cap:sync`                      | Build web assets and sync installed platforms (none yet)        |
| `npm run cap:open:ios`                  | Open an iOS project once separately scaffolded                  |

`npm run test:watch --workspace @aurea/mobile` is optional interactive testing. Ordinary unit and HTTP tests use no external services. Do not add MySQL checks to their lifecycle.

Nest's framework/platform/testing packages use 12.6.3; config and CLI follow their independent 12.x release versions. The API remains CommonJS, using Node 24's `require(esm)` support as described in the [Nest 12 migration guide](https://docs.nestjs.com/migration-guide). Jest 30 requires Node 24.9+ and VM modules for Nest's ESM packages: both API test scripts enable `--experimental-vm-modules` automatically through a small Jest launcher. The resulting Node experimental warning is expected. No ESM application rewrite or test-runner migration is required.

## Continuous integration

`.github/workflows/ci.yml` runs on pull requests and can be started manually from GitHub Actions. It uses the Node version in `.nvmrc`, installs from the root lockfile with `npm ci`, and runs formatting, lint, typechecks, unit tests, API HTTP tests, production builds, Playwright CRUD E2E, and Prisma validation. The workflow installs Playwright Chromium; GitHub's Ubuntu runner supplies Chrome for Karma.

The quality job uses a placeholder `DATABASE_URL` only for schema validation; it needs no repository secrets, local `.env`, or running MySQL. A separate `Backend MySQL checks` job provisions an ephemeral MySQL 8.4 service and a restricted test account for migrations, integration, HTTP, and restart tests. Native builds are not included. New commits to a pull request cancel its older in-progress CI run. Require both checks through GitHub branch protection/rulesets.

## Clean-start verification

From a fresh checkout or isolated copy without `node_modules`, build output, or `.env`:

1. Select the pinned Node, run `npm ci`, and copy the API environment example above. No MySQL is required.
2. Run lint, format check, typecheck, unit tests, API HTTP tests, build, and Prisma validation using the commands above.
3. Confirm localized production entry points exist at `apps/mobile/dist/mobile/browser/index.html` and `apps/mobile/dist/mobile/browser/es/index.html`. The service-worker files should be present in both locale outputs.
4. Start each server independently. Check both direct and proxied health URLs. Confirm direct `/journals`, `/settings`, `/`, and an unknown path, navigation links, and browser back/forward behavior.
5. At 320px and iPhone-sized viewports (e.g. 390×844), confirm 40×40 minimum interactive targets, no horizontal overflow, keyboard/focus behavior, Spanish expansion, and a light appearance with a dark system preference.
6. Stop Nest. Reload and navigate the frontend; IndexedDB metadata and journals should persist unchanged, with no API request required for Journal operations.
7. Serve a production locale build, load it online, wait for service-worker installation, then disconnect the network and test reload/deep links, font/assets, the picker’s first open, and Journal CRUD. Do not count a dev-server reload as offline acceptance.
8. Perform optional database and native checks separately once their prerequisites exist. Record skipped checks honestly.
9. Inspect `git status`/diff for secrets, nested lockfiles, generated artifacts, and unintended features. Preserve the existing license.

### Troubleshooting and verification limits

- Port in use: stop the conflicting process, or explicitly change the API port and dev proxy together.
- IndexedDB unavailable: enable browser storage, inspect permissions/private browsing restrictions, and reload; no temporary-storage fallback exists.
- Chrome not detected: set `CHROME_BIN` to your Chrome/Chromium executable and rerun tests.
- MySQL client missing: install/configure the optional LTS formula and PATH above. API startup and ordinary tests must still work.
- Only Command Line Tools selected: native verification is deferred until full Xcode is installed and selected.
- The production web build currently exceeds the existing 500 KB initial-bundle warning threshold (observed at about 811 KB raw / 192 KB estimated transfer), while remaining below the 1 MB error threshold. The warning is retained, not hidden by raising budgets; further optimization is needed.
- Dependency audit after the Nest 12 upgrade: runtime (`npm audit --omit=dev`) was clean. The development graph still reports advisories in Prisma's `effect` dependency and Jest's `glob`/`minimatch` dependencies. These tools process trusted local schemas/test files here; no untrusted schema or glob input is exposed. Recheck upstream updates before broader use. No force downgrade or configured peer override was applied to hide these findings.

### Implementation verification record — 2026-11-28

- A clean temporary copy, without dependencies/builds/local environment, passed `npm ci`, lint, formatting, typechecks, 7 frontend tests, 10 API unit tests, 2 HTTP tests, both production builds, and Prisma validation after copying the environment example.
- Chrome headless verified direct/lazy/fallback routes, navigation links and back/forward, no horizontal overflow at 390×844, no startup console errors, direct/proxied health, and unchanged real IndexedDB metadata after reload. Nest was then stopped: frontend reload and navigation still worked, with no shell API requests. The isolated frontend used port 4201 because an existing server occupied 4200; that server was left untouched.
- Capacitor recognized the development identifier and correct asset directory. No iOS project, sync-to-iOS, or simulator run was performed.
- Missing database configuration failed clearly; with a syntactically valid URL, the read-only connectivity command correctly failed with Prisma P1001 because no server was reachable. MySQL was not on PATH, so successful dedicated-user connectivity and `SELECT 1` remain **unverified**, not claimed complete. No system database installation or provisioning was performed.
- Inverting the port-validation condition caused the configuration tests to fail; the condition was restored and tests passed again. Git diff checks found no whitespace errors; no secrets, domain models, migrations, generated client, native artifacts, or product workflows were added.

## Boundaries and deferred work

`apps/mobile/src/app/core/` owns application-wide config/persistence. Feature-specific services stay inside their feature. `shared/` is for genuinely reusable presentation code, not a services catch-all. `entries/` and `ai/` remain documented future boundaries. The shared `@aurea/domain` package contains framework-independent Journal contracts/validation and REST contract types; it imports no Nest, Angular, Prisma, or Dexie code. `apps/api/src/journals/` owns the backend feature; `src/prisma/` owns the runtime client lifecycle.

The Journal UI uses approved light-theme colors and locally bundled Manrope/Cormorant Garamond fonts, with no dark theme. The independent Journal API does not integrate with it. Deferred: authentication/ownership, production Journal API access, frontend HTTP integration, rich text, onboarding, AI/RAG, synchronization, encryption/backup, a theme selector, analytics, push/native notifications, and native projects/simulator verification.
