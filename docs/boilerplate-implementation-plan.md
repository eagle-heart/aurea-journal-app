# Aurea Journal: Initial Boilerplate Implementation Plan

Status: proposed for review. This document does not authorize implementation.

## Goal and scope

Establish a clean, runnable foundation for incremental development: a reproducible development environment, maintainable project structure, and minimal application shell.

Use basic Ionic styling and system fonts for this iteration. Custom theme and font foundations (original step 5) are deferred to a later iteration.

This session does not implement product workflows, authentication, journal or entry CRUD, rich text editing, onboarding, AI/RAG, embeddings, synchronization, deployment, analytics, or a complete design-system component library.

## Repository inspection

At the time of planning:

- The repository contained only `LICENSE` and Git metadata.
- The working tree was clean.
- The existing license is GPL-3.0 and should be preserved.
- Node was `18.20.6` and npm was `10.8.2`.
- MySQL was not available on the current PATH; installation status needs checking.
- Xcode Command Line Tools were selected, rather than a full Xcode installation.
- No application code or design-token files were present.

## Recommended architecture

Use a lightweight npm-workspaces monorepo:

- `apps/mobile`: Angular, Ionic, Capacitor, TypeScript, RxJS, and Dexie.
- `apps/api`: NestJS and Prisma configuration for MySQL.
- One root lockfile, independently runnable applications, and no shared runtime packages yet.
- No Nx, Turborepo, Docker, or additional orchestration platform.

This is a simple arrangement for a solo developer and AI-assisted development while preserving clear frontend/backend boundaries.

### Proposed structure

```text
/
├── apps/
│   ├── mobile/
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── core/
│   │   │   │   │   ├── config/
│   │   │   │   │   └── persistence/
│   │   │   │   ├── shared/
│   │   │   │   ├── layouts/
│   │   │   │   │   └── app-shell/
│   │   │   │   ├── features/
│   │   │   │   │   ├── journals/
│   │   │   │   │   ├── entries/
│   │   │   │   │   ├── ai/
│   │   │   │   │   └── settings/
│   │   │   │   ├── app.config.ts
│   │   │   │   └── app.routes.ts
│   │   │   └── global.scss
│   │   ├── angular.json
│   │   ├── capacitor.config.ts
│   │   └── package.json
│   └── api/
│       ├── src/
│       │   ├── config/
│       │   ├── health/
│       │   ├── app.module.ts
│       │   └── main.ts
│       ├── prisma/schema.prisma
│       ├── prisma.config.ts
│       ├── test/
│       ├── .env.example
│       └── package.json
├── docs/
│   ├── boilerplate-implementation-plan.md
│   └── development.md
├── package.json
├── package-lock.json
├── .nvmrc
├── .editorconfig
├── .gitignore
└── README.md
```

Create directories when they have a purpose. Use brief boundary documentation where useful, rather than empty implementation files.

### Organization rules

- Use standalone Angular APIs and lazy feature routes.
- Use Signals for UI/application state where appropriate and RxJS for asynchronous streams.
- Application-wide frontend services belong in `core/`; feature ser@vices stay inside their feature.
- Reserve `shared/` for genuinely reusable presentation code; avoid a catch-all `services/` directory.
- Keep persistence implementation out of page components.
- Add shared frontend/backend packages only when an actual shared contract exists.
- Add backend domain modules when implemented, not as empty modules today.
- Avoid NgRx, generic repository frameworks, and speculative abstraction.

## Ordered implementation steps

### 1. Establish the toolchain and workspace

**Create/configure**

- Select a supported Node LTS compatible with the chosen Angular, Ionic, Capacitor, NestJS, and Prisma versions. Start by evaluating Node 24 LTS.
- Pin Node in `.nvmrc` and document npm requirements.
- Create a private root package with npm workspaces and one root lockfile.
- Scaffold the applications without nested Git repositories or separate lockfiles.

**Why and architectural decisions**

A reproducible environment prevents framework-version conflicts and keeps installation simple. Verify compatibility before scaffolding rather than independently installing every package's latest version.

**Dependencies**

Compatible stable Angular CLI and Nest CLI, invoked locally or through versioned `npx`; npm workspaces.

**Likely files**

`package.json`, `package-lock.json`, `.nvmrc`, and application manifests.

**Verification gate**

- Selected Node/npm versions match documentation.
- Root installation succeeds and both applications appear as workspaces.
- No peer-dependency overrides or `--legacy-peer-deps` are required.

### 2. Configure repository hygiene and code quality

**Create/configure**

- Strict TypeScript for both applications and strict Angular template checking.
- ESLint flat configuration using framework-compatible presets.
- Prettier and `.editorconfig`.
- Ignore dependencies, builds, coverage, generated clients, local environment files, and native build artifacts.
- Preserve tracked `.env.example` files and the existing license.

**Why and architectural decisions**

Establish consistent defaults before code grows. Keep application-specific compiler settings separate rather than forcing Angular and Nest into one shared TypeScript configuration.

**Dependencies**

ESLint, TypeScript ESLint, Angular ESLint, Prettier, and compatible configuration packages.

**Likely files**

Root formatting/ignore files and per-application ESLint and TypeScript configurations.

**Verification gate**

- Lint, formatting checks, and typechecks pass.
- Angular templates are included in checks.
- Local secrets and generated output are ignored.

### 3. Bootstrap Angular and Ionic

**Create/configure**

- A standalone Angular application with SCSS and routing.
- Ionic standalone providers, component imports, and required global styles.
- Client-side rendering only.
- Use the change-detection mode supported by the selected Angular/Ionic combination; verify compatibility rather than forcing zoneless operation.

**Why and architectural decisions**

Start with the smallest supported integration. No SSR, NgRx, application-wide store, or custom reactive architecture is needed.

**Dependencies**

Angular, Angular Router, RxJS, `@ionic/angular`, and required framework peers.

**Likely files**

`apps/mobile/angular.json`, `src/main.ts`, root component, `app.config.ts`, and `global.scss`.

**Verification gate**

- Frontend serves at `http://localhost:4200`.
- Root Ionic component renders without console errors.
- Production web build succeeds.

### 4. Add minimal navigation and feature boundaries

**Create/configure**

- A minimal `ion-app` and router-outlet hierarchy.
- Lazy-loaded standalone placeholders for `/journals` and `/settings`.
- Redirect `/` to `/journals` and provide an unknown-route fallback.
- Minimal accessible navigation between the placeholders.
- Document `entries/` and `ai/` as future boundaries without creating fake workflows.

**Why and architectural decisions**

Two routes are sufficient to verify navigation and lazy loading. Do not commit to final tabs, Home information architecture, or entry navigation yet.

**Dependencies**

Existing Angular Router and Ionic packages only.

**Likely files**

`app.routes.ts`, `layouts/app-shell/`, and placeholder components under `features/`.

**Verification gate**

- Both routes work directly and through navigation.
- Browser back/forward navigation works.
- The shell fits an iPhone-sized viewport without horizontal scrolling.
- No journal data, editor, or AI interface exists.

### 5. Keep basic styling; defer theme and font foundations

**Status**

Custom theme and font foundations are deferred to a later iteration. This step only defines the minimal styling scope for the current boilerplate.

**Create/configure**

- Use Ionic's default component styling and system fonts.
- Add only minimal spacing, layout, and safe-area adjustments needed for a readable, accessible shell.
- Do not introduce custom design tokens, token-to-Ionic mappings, custom light/dark themes, or font assets.

**Why and architectural decisions**

Keep the shell usable without committing to visual design decisions. Semantic tokens, custom light/dark foundations, and locally served Cormorant Garamond and Manrope fonts will be considered in a later iteration, along with their design values and font licenses. No theme-settings flow or component library is included.

**Dependencies**

Existing Ionic styles only; no additional styling framework or font dependencies.

**Likely files**

`global.scss` and shell/placeholder component styles, only where needed. No custom theme directory or font assets are required.

**Verification gate**

- The shell is readable and navigation remains accessible with basic Ionic styling and system fonts.
- There are no custom font assets or external font-service requests.
- Layout respects safe areas and fits an iPhone-sized viewport without horizontal scrolling.
- Styling remains limited to essential shell layout; custom theme and font verification is deferred.

### 6. Configure Capacitor

**Create/configure**

- Capacitor app name, development identifier, and `webDir`.
- Match `webDir` to the actual Angular output directory containing `index.html`.
- Establish build/sync/open script conventions.

**Why and architectural decisions**

Recommended scope: configure Capacitor now; do not require a native iOS project today. A simulator run requires full Xcode, not only the currently selected Command Line Tools.

Do not add Android or unused native plugins. Do not commit a permanent live-reload `server.url`.

**Dependencies**

Matching `@capacitor/core` and `@capacitor/cli` versions. Add `@capacitor/ios` only if native scaffolding is explicitly included.

**Likely files**

`apps/mobile/capacitor.config.ts`, workspace scripts, and optionally `ios/`.

**Verification gate**

- Web assets are built into the configured directory.
- Capacitor configuration is recognized.
- If iOS is included, `cap sync ios` succeeds and the shell opens in a simulator.
- Native prerequisites or deferred checks are explicitly documented.

### 7. Prepare the Dexie persistence boundary

**Create/configure**

- One Dexie database owner under `core/persistence/`.
- A small injectable initialization service.
- One internal metadata table to verify database creation and versioning.
- Explicit initialization failure handling, without silently switching to temporary memory storage.
- A test seam using a fresh database per test.

**Why and architectural decisions**

Prove IndexedDB works without designing journal or entry schemas. Keep Dexie out of pages and add feature-specific repositories only when CRUD is implemented.

This is not encryption, synchronization, durable backup, or protection against browser storage eviction.

**Dependencies**

`dexie`; `fake-indexeddb` for tests.

**Likely files**

`core/persistence/local-database.ts`, an initialization service, and tests.

**Verification gate**

- The browser creates the database and metadata table.
- Internal metadata survives reload.
- Tests cover opening, persistence, and initialization failure handling.
- Frontend initialization does not require the backend.

### 8. Bootstrap NestJS and validated configuration

**Create/configure**

- Minimal Nest application and `/api/health` liveness endpoint.
- Validated environment configuration with typed access.
- Development host/port defaults and graceful shutdown support.
- No logging of secrets or request bodies.

**Why and architectural decisions**

Backend startup must not require MySQL before database-backed functionality exists. Health reports process liveness, not database readiness.

Use `@nestjs/config` with a small validation function rather than a large configuration framework.

**Dependencies**

Nest core/platform packages, `@nestjs/config`, and scaffold-required runtime dependencies.

**Likely files**

`src/main.ts`, `app.module.ts`, `config/`, `health/`, and `.env.example`.

**Verification gate**

- Backend starts at `http://localhost:3000`.
- `/api/health` returns HTTP 200.
- Invalid configuration produces clear startup errors.
- Backend starts with MySQL stopped.

### 9. Establish frontend/backend configuration boundaries

**Create/configure**

- Browser development proxy from `/api` to Nest.
- Typed public frontend configuration using `/api` by default in the browser.
- Backend `.env.example` documenting `HOST`, `PORT`, `NODE_ENV`, and `DATABASE_URL`.
- Explicit environment loading that works from root scripts and the API directory.
- Documentation for native API addressing.

**Why and architectural decisions**

Frontend configuration is public, even when supplied through environment files. Credentials belong only in backend configuration.

The shell must not depend on an API request. Verify integration through a development health request, not a permanent backend-status feature.

**Dependencies**

Existing tooling only.

**Likely files**

Mobile proxy/public configuration, backend configuration, environment examples, and developer documentation.

**Verification gate**

- A browser request to `/api/health` reaches Nest through the proxy.
- Frontend works when Nest is stopped.
- Browser bundles contain no secrets.
- Physical-device `localhost` limitations are documented.
- If direct native API access is enabled, CORS is limited to explicit origins.

### 10. Initialize Prisma and local MySQL configuration

**Create/configure**

- Prisma configuration with MySQL provider using the selected version's supported configuration format.
- An empty domain schema: no user, journal, or entry models.
- Native local MySQL LTS setup instructions, preferably through Homebrew.
- A dedicated development database and scoped development user.
- An explicit, non-destructive database connectivity check.

**Why and architectural decisions**

Do not invent product models to justify tooling setup. Do not require client generation or migrations against an empty schema.

Add the generated client, any version-required adapter, and injectable Prisma service with the first real model. No Docker, seed data, automatic schema changes, or runtime database connection is necessary today.

**Dependencies**

Prisma CLI initially. Add `@prisma/client` and any required adapter when a usable client is introduced.

**Likely files**

`prisma/schema.prisma`, `prisma.config.ts`, `.env.example`, database documentation, and a connectivity-check script if needed.

**Verification gate**

- Prisma configuration/schema validation succeeds.
- Dedicated credentials connect to the development database.
- Read-only `SELECT 1` succeeds.
- No domain tables or migrations are created.
- Missing database configuration gives a clear error for database commands, not ordinary API startup.

### 11. Add testing foundations and developer scripts

**Create/configure**

Frontend tests:

- Shell rendering.
- Basic route navigation.
- Persistence initialization and reload behavior.

Backend tests:

- Configuration validation.
- Health controller.
- HTTP-level health endpoint without MySQL.

**Why and architectural decisions**

Use the supported Angular CLI test runner and Nest's standard testing setup rather than forcing one runner across both applications. Ordinary tests should not need external services.

Use two development terminals initially; a combined watcher is optional, not necessary infrastructure.

**Dependencies**

Framework-native testing packages, Supertest, and `fake-indexeddb`.

**Likely files**

Per-app tests/configuration and root/workspace scripts.

**Proposed root commands**

| Command | Purpose |
| --- | --- |
| `npm run dev:mobile` | Start browser frontend |
| `npm run dev:api` | Start backend watcher |
| `npm run build` | Build both applications |
| `npm run lint` | Lint both applications |
| `npm run typecheck` | Check both applications |
| `npm run format:check` | Check formatting |
| `npm test` | Run unit tests without watch mode |
| `npm run test:api:e2e` | Run API HTTP smoke tests |
| `npm run db:validate` | Validate Prisma configuration/schema |
| `npm run db:check` | Verify local database connectivity |

**Verification gate**

- Every documented command exists and exits correctly.
- Tests run without external services.
- Database checks remain separate from ordinary tests.

### 12. Document and perform clean-start verification

**Create/configure**

Document prerequisites, pinned toolchain, installation, environment setup, development commands, optional MySQL setup, Capacitor/Xcode requirements, project boundaries, troubleshooting, and explicitly deferred functionality.

**Why and architectural decisions**

Setup must be reproducible without relying on knowledge from the implementation conversation.

**Dependencies**

None.

**Likely files**

`README.md`, `docs/development.md`, and environment examples.

**Verification gate**

Follow the documentation from a fresh checkout or clean temporary copy:

1. Install with `npm ci`.
2. Create local configuration from examples.
3. Run lint, formatting checks, typechecks, tests, builds, and Prisma validation.
4. Start frontend and backend independently.
5. Verify navigation and the proxied health request.
6. Stop Nest and confirm the frontend still works.
7. Verify IndexedDB persistence.
8. Perform native and database checks separately where included.
9. Inspect Git changes for secrets, generated artifacts, or unintended features.

## Decisions needed now

| Decision | Recommendation |
| --- | --- |
| Repository organization | npm-workspaces monorepo |
| Toolchain versions | Compatible stable releases, pinned after compatibility checks |
| Package manager | npm with one root lockfile |
| Native scope | Configure Capacitor now; defer iOS project/simulator unless explicitly wanted |
| Capacitor identifier | Approved reverse-domain identifier; clearly label any temporary identifier |
| MySQL provisioning | Native local MySQL LTS; no Docker |

## Decisions safely postponed

- Journal/entry schemas, IDs, indexes, timestamps, and migrations.
- API contracts and shared DTO packages.
- Authentication and ownership rules.
- Synchronization and conflict resolution.
- Encryption, backup/export, and native storage alternatives.
- AI providers, embeddings, vector storage, LangChainJS, Ollama, Chroma, and RAG.
- Final tabs, onboarding, editors, calendars, and complete screens.
- Theme and font foundations: design-token sources and values, Ionic token mappings, custom light/dark themes, local Cormorant Garamond and Manrope fonts, and font-license notices.
- Theme preference persistence.
- PWA service workers and offline browser reload/install behavior.
- Deployment, production CI/CD, analytics, push notifications, and native notifications.

## Potential risks and safeguards

| Risk | Safeguard |
| --- | --- |
| Angular/Ionic version or change-detection incompatibility | Verify peer support and shell behavior before expanding dependencies |
| Incorrect Capacitor asset directory | Point `webDir` at the actual build directory containing `index.html` |
| Missing full Xcode | Treat native simulator work as a separate prerequisite |
| IndexedDB eviction or WKWebView differences | Test browser now; verify real-device persistence before storing valuable journal data |
| Overstating offline support | Distinguish no API dependency from PWA caching and guaranteed durable storage |
| Prisma setup expanding into schema design | Validate configuration/connectivity only; defer models and client integration |
| Native/browser API differences | Browser proxy, documented native addressing, and explicit CORS where needed |
| Secret leakage or inconsistent environment loading | Backend-only secrets, ignored local files, and explicit loading paths |
| Dependency and abstraction creep | No NgRx, generic repositories, empty backend modules, AI packages, or orchestration frameworks |

## Definition of Done

- [ ] Workspace structure and a single lockfile are established.
- [ ] Compatible Node/npm versions are documented and pinned.
- [ ] Dependencies install successfully from the repository root.
- [ ] Frontend starts and builds successfully.
- [ ] Standalone Ionic shell and lazy placeholder navigation work.
- [ ] iPhone-sized layout has no obvious overflow.
- [ ] Capacitor points to the correct build output.
- [ ] Native verification is completed only if included in scope; otherwise its prerequisites are documented.
- [ ] Basic Ionic styling and system fonts keep the shell readable and accessible; custom theme and font foundations remain deferred.
- [ ] Dexie initializes and internal metadata survives reload.
- [ ] Frontend works without the API.
- [ ] Nest starts independently and serves `/api/health`.
- [ ] Configuration is validated and secrets remain backend-only.
- [ ] Prisma is initialized and validates without invented domain models.
- [ ] Local MySQL setup and connectivity are verified separately.
- [ ] Lint, formatting checks, typechecks, tests, and builds pass.
- [ ] Clear scripts and environment examples exist.
- [ ] Setup documentation works from a fresh checkout.
- [ ] The existing license is preserved.
- [ ] No real product flows, authentication, synchronization, AI functionality, or production database features are implemented.

## Review boundary

Review and approve this plan before beginning implementation. Any changes to scope, native verification, or toolchain choices should be resolved before scaffolding. Design-token and custom-font decisions are deferred to a later iteration and do not block this boilerplate.
