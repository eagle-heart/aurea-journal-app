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

Frontend: `http://localhost:4200`. `/` redirects to the lazy `/journals` placeholder; `/settings` is the other placeholder. Unknown paths redirect to journals. Navigation supports browser history. The shell initializes IndexedDB, but never calls the API and works with Nest stopped.

API: `http://localhost:3000/api/health` returns `{"status":"ok"}`. This is process liveness, **not database readiness**. MySQL need not be installed or running. Shutdown hooks handle termination signals. No request-body or credential logging is configured.

The equivalent app-directory commands are `npm start` in `apps/mobile` and `npm run start:dev` in `apps/api`. After building, `npm start --workspace @aurea/api` runs the compiled backend.

## Configuration boundaries

- API configuration loads **apps/api/.env** explicitly, both from root scripts and the API directory, in source and compiled execution. Exported process variables take precedence. Tests skip the local environment file.
- `HOST` defaults to `localhost`; `PORT` to `3000`; `NODE_ENV` to `development`. A blank host, non-integer/out-of-range port, or unsupported environment causes a clear startup error. Supported environments: `development`, `test`, `production`.
- `DATABASE_URL` is backend-only and optional at API startup. Explicit database commands require a valid `mysql://` URL containing a host and database. Never commit local `.env` files or use production credentials.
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

`core/persistence/local-database.ts` owns the single Dexie database `aurea-journal`, version 1, with one internal `metadata` table. The injectable initializer creates `createdAt` once in a transaction before Angular bootstrap completes. Failures reject initialization and display an accessible startup alert; no in-memory fallback claims success. Enable browser storage and reload after resolving a failure. Do not clear site data if it contains anything important.

Inspect Application → IndexedDB in browser developer tools. Record the `createdAt` metadata, reload, and confirm it stays unchanged. Tests use fresh database names and fake IndexedDB, including reopening through a new owner and opening/write failure cases.

This proves local initialization only: it is **not encryption, synchronization, backup, guaranteed durability, or protection against eviction**. No journals or entries are stored. Real-device/WKWebView persistence must be verified before valuable data is introduced. No service worker/PWA caching is included: no API dependency does not guarantee an offline browser reload.

## Capacitor (configuration only)

`apps/mobile/capacitor.config.ts` sets the app name to Aurea Journal and uses **temporary development identifier** `dev.aurea.journal`. Replace it with an approved identifier before native distribution. Core and CLI are matching 8.6.3 releases in the lockfile. `webDir` is `dist/mobile/browser`, the Angular output containing `index.html`.

```sh
npm run build --workspace @aurea/mobile
npm run cap:config
```

`npm run cap:sync` builds web assets then invokes Capacitor sync. No native platforms are installed, so this is not evidence of an iOS sync. `npm run cap:open:ios` is the future open convention and will fail until an iOS project exists. No Android or native plugins are added.

iOS scaffolding/simulator work is explicitly deferred. It requires full Xcode (not just Command Line Tools), a compatible simulator/runtime, selection via `xcode-select`, and later installation of a matching `@capacitor/ios`, `cap add ios`, `cap sync ios`, and `cap open ios` from `apps/mobile`. Select and verify the prerequisites when native work is authorized; do not treat the current configuration as a simulator-tested app.

## Optional native MySQL setup

No Docker, runtime database connection, models, generated client, migrations, or seed data are included. Do not run `prisma migrate` or `db push` for this empty schema. Client/adapter/service integration waits for the first real model.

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
GRANT SELECT ON aurea_development.* TO 'aurea_dev'@'127.0.0.1';
```

Only SELECT is needed now. Do not grant global privileges or use the administrator account in `DATABASE_URL`. Future migrations will need a separately considered privileges policy. Set `DATABASE_URL` in `apps/api/.env` to match these credentials; URL-encode special characters in the password.

```sh
npm run db:validate
npm run db:check
```

Validation checks Prisma configuration/schema without contacting the database. The connectivity command executes **only `SELECT 1;`** via Prisma against the configured datasource, succeeds only if it connects/executes, and makes no schema changes. Both commands also work from `apps/api`. A missing `DATABASE_URL` gives a configuration error only for these commands. A server that is stopped or bad credentials cause `db:check` to exit nonzero. Verify no domain tables with a manual `SHOW TABLES;` if desired. No database provisioning is automated.

## Commands and tests

| Root command           | Purpose                                                         |
| ---------------------- | --------------------------------------------------------------- |
| `npm run dev:mobile`   | Browser frontend watcher                                        |
| `npm run dev:api`      | Backend watcher                                                 |
| `npm run build`        | Production web and API builds                                   |
| `npm run lint`         | Both applications, including Angular templates                  |
| `npm run typecheck`    | Angular development compile and strict API TypeScript check     |
| `npm run format:check` | Repository Prettier check                                       |
| `npm test`             | Non-watch ChromeHeadless frontend tests and Jest API unit tests |
| `npm run test:api:e2e` | Supertest HTTP tests with no MySQL                              |
| `npm run db:validate`  | Prisma config/schema check, no connection                       |
| `npm run db:check`     | Explicit, read-only database connectivity check                 |
| `npm run cap:config`   | Inspect resolved Capacitor configuration                        |
| `npm run cap:sync`     | Build web assets and sync installed platforms (none yet)        |
| `npm run cap:open:ios` | Open an iOS project once separately scaffolded                  |

`npm run test:watch --workspace @aurea/mobile` is optional interactive testing. Ordinary unit and HTTP tests use no external services. Do not add MySQL checks to their lifecycle.

Nest's framework/platform/testing packages use 12.6.3; config and CLI follow their independent 12.x release versions. The API remains CommonJS, using Node 24's `require(esm)` support as described in the [Nest 12 migration guide](https://docs.nestjs.com/migration-guide). Jest 30 requires Node 24.9+ and VM modules for Nest's ESM packages: both API test scripts enable `--experimental-vm-modules` automatically through a small Jest launcher. The resulting Node experimental warning is expected. No ESM application rewrite or test-runner migration is required.

## Continuous integration

`.github/workflows/ci.yml` runs on pull requests and can be started manually from GitHub Actions. It uses the Node version in `.nvmrc`, installs from the root lockfile with `npm ci`, and runs formatting, lint, typechecks, unit tests, API HTTP tests, production builds, and Prisma validation. GitHub's Ubuntu runner supplies Chrome for the frontend tests.

CI uses a placeholder `DATABASE_URL` only for schema validation; it needs no repository secrets, local `.env`, or running MySQL. Database connectivity and native builds are not included. New commits to a pull request cancel its older in-progress CI run. To enforce passing checks before merging, configure a GitHub branch protection rule or ruleset requiring `Quality checks`.

## Clean-start verification

From a fresh checkout or isolated copy without `node_modules`, build output, or `.env`:

1. Select the pinned Node, run `npm ci`, and copy the API environment example above. No MySQL is required.
2. Run lint, format check, typecheck, unit tests, API HTTP tests, build, and Prisma validation using the commands above.
3. Confirm `apps/mobile/dist/mobile/browser/index.html` exists and `npm run cap:config` resolves that web directory.
4. Start each server independently. Check both direct and proxied health URLs. Confirm direct `/journals`, `/settings`, `/`, and an unknown path, navigation links, and browser back/forward behavior.
5. At an iPhone-sized viewport (e.g. 390×844), confirm navigation remains accessible and there is no horizontal overflow. Inspect the console for startup errors.
6. Stop Nest. Reload and navigate the frontend; IndexedDB metadata should persist unchanged, with no API request required by the shell.
7. Perform optional database and native checks separately once their prerequisites exist. Record skipped checks honestly.
8. Inspect `git status`/diff for secrets, nested lockfiles, generated artifacts, and unintended features. Preserve the existing license.

### Troubleshooting and verification limits

- Port in use: stop the conflicting process, or explicitly change the API port and dev proxy together.
- IndexedDB unavailable: enable browser storage, inspect permissions/private browsing restrictions, and reload; no temporary-storage fallback exists.
- Chrome not detected: set `CHROME_BIN` to your Chrome/Chromium executable and rerun tests.
- MySQL client missing: install/configure the optional LTS formula and PATH above. API startup and ordinary tests must still work.
- Only Command Line Tools selected: native verification is deferred until full Xcode is installed and selected.
- The production web build currently has an initial bundle of about 603 KB (about 156 KB estimated transfer), above the existing 500 KB warning budget but below its 1 MB error limit. The warning is retained, not hidden by raising budgets.
- Dependency audit after the Nest 12 upgrade: runtime (`npm audit --omit=dev`) was clean. The development graph still reports advisories in Prisma's `effect` dependency and Jest's `glob`/`minimatch` dependencies. These tools process trusted local schemas/test files here; no untrusted schema or glob input is exposed. Recheck upstream updates before broader use. No force downgrade or configured peer override was applied to hide these findings.

### Implementation verification record — 2026-11-28

- A clean temporary copy, without dependencies/builds/local environment, passed `npm ci`, lint, formatting, typechecks, 7 frontend tests, 10 API unit tests, 2 HTTP tests, both production builds, and Prisma validation after copying the environment example.
- Chrome headless verified direct/lazy/fallback routes, navigation links and back/forward, no horizontal overflow at 390×844, no startup console errors, direct/proxied health, and unchanged real IndexedDB metadata after reload. Nest was then stopped: frontend reload and navigation still worked, with no shell API requests. The isolated frontend used port 4201 because an existing server occupied 4200; that server was left untouched.
- Capacitor recognized the development identifier and correct asset directory. No iOS project, sync-to-iOS, or simulator run was performed.
- Missing database configuration failed clearly; with a syntactically valid URL, the read-only connectivity command correctly failed with Prisma P1001 because no server was reachable. MySQL was not on PATH, so successful dedicated-user connectivity and `SELECT 1` remain **unverified**, not claimed complete. No system database installation or provisioning was performed.
- Inverting the port-validation condition caused the configuration tests to fail; the condition was restored and tests passed again. Git diff checks found no whitespace errors; no secrets, domain models, migrations, generated client, native artifacts, or product workflows were added.

## Boundaries and deferred work

`apps/mobile/src/app/core/` owns application-wide config/persistence. Feature-specific services stay inside their feature. `shared/` is for genuinely reusable presentation code, not a services catch-all. `entries/` and `ai/` remain documented future boundaries. Backend domain modules are added only with real functionality; there is no shared runtime contract package.

Styling remains Ionic defaults and system fonts, with essential shell spacing/safe-area layout only. Deferred: product CRUD, authentication, rich text, onboarding, AI/RAG, synchronization, encryption/backup, theme/font foundations, final information architecture, PWA caching, deployment, analytics, push/native notifications, domain schemas/migrations, Prisma client integration, and native projects/simulator verification.
