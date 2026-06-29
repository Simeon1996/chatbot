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

## Demo mode (no backend)

Run the console without the FastAPI backend or any AI integration:

```bash
npm run dev:demo            # http://localhost:3000, fully in-browser
# or build a standalone demo: npm run build:demo && npm start
```

With `NEXT_PUBLIC_DEMO_MODE=1`, the browser never calls the backend. A seeded
"Lumen" corpus powers chat (keyword-retrieval-grounded answers with real
citations), sources, sync jobs, documents, chunks, and raw content. Demo data is
stored in your browser; reset it from the Settings control in the sidebar.

## Conversations
Conversations are persisted by the backend and listed in the left-hand chat rail
(fetched via `GET /chat/conversations`). Click a conversation to continue it — the
URL updates to `?c=<id>` so the thread can be deep-linked or bookmarked. The
"New chat" button starts a fresh conversation.

Known limitations: conversations cannot be renamed, deleted, or searched from the
UI, and chat responses are not streamed (the full reply is returned in one request).

## Scripts
- `npm run dev` — dev server
- `npm run build` / `npm start` — production build & serve
- `npm test` — unit tests (Vitest)
- `npm run lint` / `npm run typecheck`
