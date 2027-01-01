# Aurea Journal

Aurea Journal is a private npm-workspaces monorepo: an Angular/Ionic frontend with offline-capable local Journal management and a Nest/Prisma/MySQL backend. Browser Journal CRUD runs entirely in IndexedDB; the API is not required for it. A separate local development/test-only [Journal REST API](docs/journal-api.md) supports MySQL persistence; authentication and synchronization are not implemented.

## Requirements

- Node.js `24.22.3` (use `nvm install` and `nvm use` from the repository root)
- npm 10 or newer (verified with npm 11.19.1)
- Chrome or Chromium for frontend tests (`CHROME_BIN` if not auto-detected); Playwright Chromium for frontend E2E (`npx playwright install chromium`)

Install dependencies once from the repository root with `npm ci`. See [development setup](docs/development.md) for commands and scope boundaries.

```sh
cp apps/api/.env.example apps/api/.env
npm run dev:mobile
# In another terminal:
npm run dev:api
```

Open `http://localhost:4200`. The API serves `http://localhost:3000/api/health`. Journal API routes are disabled by default and cannot be enabled in production. MySQL is optional unless explicitly enabling backend CRUD or running database suites. Ordinary unit/HTTP tests need no database. Capacitor is configured only; no native project is included.

Quality checks: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run e2e --workspace @aurea/mobile`, `npm run test:api:e2e`, and `npm run build`. The production web build includes English and Spanish outputs with app-shell caching. See [development setup](docs/development.md) for offline limitations and storage details. Run `npm run db:validate` separately after copying the environment example; it does not connect to MySQL.

License: [GPL-3.0](LICENSE).
