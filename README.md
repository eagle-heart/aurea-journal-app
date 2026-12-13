# Aurea Journal

Aurea Journal is a private npm-workspaces monorepo: an Angular/Ionic frontend with offline-capable local Journal management, a Nest liveness API, and Prisma/MySQL tooling. Journal CRUD runs entirely in the browser using IndexedDB; the API is not required for it.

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

Open `http://localhost:4200`. The API serves `http://localhost:3000/api/health`; MySQL is optional and not needed for either app or tests. Capacitor is configured only; no native project is included.

Quality checks: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run e2e --workspace @aurea/mobile`, `npm run test:api:e2e`, and `npm run build`. The production web build includes English and Spanish outputs with app-shell caching. See [development setup](docs/development.md) for offline limitations and storage details. Run `npm run db:validate` separately after copying the environment example; it does not connect to MySQL.

License: [GPL-3.0](LICENSE).
