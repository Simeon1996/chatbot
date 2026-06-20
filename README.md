# RAG ChatBot Console

A Next.js console for the Extensible RAG ChatBot backend: chat with citations,
source management, sync jobs, and document/chunk browsing.

## Prerequisites
- Node >= 20
- The FastAPI backend running (default `http://127.0.0.1:8000`)

## Setup
```bash
npm install
cp .env.example .env.local   # adjust BACKEND_URL if needed
npm run dev                  # http://localhost:3000
```

## How it works
- The browser only talks to Next.js. `app/api/backend/[...path]/route.ts` proxies
  requests to the FastAPI backend, injecting `X-Tenant-Id` / `X-User-Id` from cookies.
- Set the tenant/user via the Settings control in the sidebar (defaults
  `tenant_default` / `user_default`).
- Chat history is kept in the browser (the backend exposes no history endpoint);
  "New" clears the conversation.

## Scripts
- `npm run dev` — dev server
- `npm run build` / `npm start` — production build & serve
- `npm test` — unit tests (Vitest)
- `npm run lint` / `npm run typecheck`
