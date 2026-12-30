# Moonlay Tasks: frontend

Next.js (App Router), React, TypeScript, Tailwind CSS and shadcn/ui components.

## Run

The backend must be running first, see `../backend/README.md`. Node.js 20.9 or newer is needed.

```powershell
npm.cmd ci
npm.cmd run dev
```

On macOS or Linux, use `npm` instead of `npm.cmd`. Open http://localhost:3000.

The API is expected at `http://127.0.0.1:8000`. To use another address, copy `.env.example`
to `.env.local` and change `API_URL`.

## Checks

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
```

## Login and tokens

The browser never receives the JWT. The Next.js server stores it in an `httpOnly` cookie
(`src/app/api/session`) and adds it to each request it forwards to the API
(`src/app/api/backend`).

## Structure

```text
src/
  app/          pages, and the two API routes that talk to the backend
  components/   ui (shadcn/ui style) and layout
  features/     assistant, auth, dashboard, tasks, users
  lib/          API client, dates, helpers
  server/       code that runs only on the server
  proxy.ts      redirects between login and the app
```
