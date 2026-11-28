# Aurea Journal

Aurea Journal is a private npm-workspaces monorepo: an Angular/Ionic shell with local metadata persistence, a Nest liveness API, and Prisma/MySQL tooling. Product workflows are not implemented.

## Requirements

- Node.js `24.22.3` (use `nvm install` and `nvm use` from the repository root)
- npm 10 or newer (verified with npm 11.19.1)
- Chrome or Chromium for frontend tests (`CHROME_BIN` if not auto-detected)

Install dependencies once from the repository root with `npm ci`. See [development setup](docs/development.md) for commands and scope boundaries.

```sh
cp apps/api/.env.example apps/api/.env
npm run dev:mobile
# In another terminal:
npm run dev:api
```

Open `http://localhost:4200`. The API serves `http://localhost:3000/api/health`; MySQL is optional and not needed for either app or tests. Capacitor is configured only; no native project is included.

Quality checks: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run test:api:e2e`, and `npm run build`. Run `npm run db:validate` separately after copying the environment example; it does not connect to MySQL.

License: [GPL-3.0](LICENSE).
