# Development

## Prerequisites and install

Use Node.js `24.22.3`, pinned in `.nvmrc`, and npm 10 or newer. With nvm, run `nvm install` then `nvm use` from the repository root. Install all workspaces with:

```sh
npm ci
```

## Mobile web shell

```sh
npm run dev:mobile
npm run build
npm run lint
npm run typecheck
npm run format:check
```

The development server is available at `http://localhost:4200`. `/` redirects to `/journals`; `/settings` is the other lazy-loaded placeholder. The frontend does not require an API. Use the browser's normal back and forward controls to navigate route history.

## Boundaries and deferred work

`apps/mobile/src/app/core/` is reserved for application-wide concerns and `shared/` for genuinely reusable presentation code. Feature-specific code belongs in `features/<feature>/`. `entries/` and `ai/` are future boundaries, not implemented workflows. There is no API implementation yet.

This iteration uses Ionic's basic styles and system fonts only. Custom design tokens, theme foundations, font assets, product workflows, authentication, persistence, Capacitor/native projects, and backend/database setup are deferred. No external font services are used.
