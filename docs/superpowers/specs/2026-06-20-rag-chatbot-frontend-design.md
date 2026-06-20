# RAG ChatBot Console — Frontend Design

- **Date:** 2026-06-20
- **Status:** Approved (pending spec review)
- **Backend:** `~/PycharmProjects/ChatBot` — Extensible RAG ChatBot (FastAPI)
- **Frontend location:** `/home/ubuntu/Documents/personal/chatbot` (standalone repo)

## 1. Goal

A dedicated, great-looking web console for the existing FastAPI RAG backend. It must
be **simplistic** (small dependency set, focused screens, no needless abstraction) while
being **well designed** (real typographic hierarchy, an intentional accent, careful
spacing — not a stock template). Scope is the **full console**: chat plus source
management, sync jobs, and document/chunk browsing.

## 2. Backend surface (the contract this frontend consumes)

Base URL default: `http://127.0.0.1:8000`. No CORS is configured. Identity is via two
optional headers, falling back to server defaults:

- `X-Tenant-Id` (default `tenant_default`)
- `X-User-Id` (default `user_default`)

Endpoints:

| Method & path | Purpose | Request | Response |
| --- | --- | --- | --- |
| `GET /health` | liveness + registered source types | — | `{ status, registered_source_types[] }` |
| `POST /chat` | ask a question | `{ message, conversation_id?, selected_source_ids[] }` | `{ conversation_id, answer, citations[], grounded }` |
| `GET /sources` | list sources | — | `SourceResponse[]` |
| `POST /sources` | create source | `{ name, source_type, config{}, sync_policy? }` | `SourceResponse` |
| `GET /sources/{id}` | source + policy | — | `SourceResponse` |
| `POST /sources/{id}/sync` | run manual sync | — | `{ sync_job_id, status, stats{}, errors[] }` |
| `GET /sync-jobs/{id}` | sync job status | — | `SyncJobResponse` |
| `GET /sources/{id}/documents` | docs for a source | — | `DocumentRecordResponse[]` |
| `GET /documents/{id}/chunks` | chunks for a doc | — | `ChunkRecordResponse[]` |

Enums:

- `SourceType`: `url`, `database`, `local_path`, `remote_path`, `s3`, `google_drive`, `notion`
- `SyncMode`: `manual`, `every_15_minutes`, `hourly`, `daily`, `weekly`, `monthly`
- `SyncJobStatus`: `pending`, `running`, `success`, `partial_success`, `failed`, `cancelled`

Key shapes (mirrored as TypeScript types):

- `SourceResponse`: `id, tenant_id, name, source_type, config{}, sync_policy_id?, enabled, created_at, updated_at, sync_policy?`
- `SyncPolicyResponse`: `id, tenant_id, mode, cron_expression?, timezone, enabled, created_at, updated_at`
- `SyncJobResponse`: `id, tenant_id, source_id, status, started_at?, finished_at?, error_message?, stats{}, errors[]`
- `DocumentRecordResponse`: `id, tenant_id, source_id, external_id, uri, title?, mime_type?, content_hash, metadata{}, last_seen_at, deleted_at?`
- `ChunkRecordResponse`: `id, tenant_id, source_id, document_id, chunk_index, text, metadata{}`
- `CitationResponse`: `document_id?, source_id?, uri?, title?, page_number?`

### Two binding constraints

1. **No CORS** on the backend → the browser must not call FastAPI directly. All traffic
   is proxied through Next.js server routes (see §4).
2. **No conversation-history endpoint.** The backend persists messages but does not expose
   retrieval. The chat thread is therefore **client-side state**; `conversation_id` from the
   first `/chat` response is reused for follow-ups so the backend keeps server-side context.

## 3. Stack

- **Next.js 15** (App Router, TypeScript, strict).
- **Tailwind CSS v4** + a small set of hand-rolled primitives (Button, Card, Input,
  Textarea, Select, Badge, Dialog, Toast, Spinner). No heavy component library.
- **TanStack Query** for server state: list fetching, cache invalidation, and sync-job
  polling.
- **Lucide** for icons.
- Tooling: ESLint, Prettier, **Vitest + Testing Library** for tests.

That is the entire dependency footprint.

## 4. Backend connection & identity

- **Proxy:** a catch-all Route Handler at `app/api/backend/[...path]/route.ts` forwards
  `GET`/`POST` to `${BACKEND_URL}/${path}`, copying the request body and injecting the
  identity headers. It returns the upstream status + JSON, normalizing FastAPI errors
  (`{ detail }`) into a consistent shape `{ error: string }`.
- `BACKEND_URL` comes from env (`.env.local`), default `http://127.0.0.1:8000`.
- **Identity:** a **Settings** popover (gear in the top bar) sets **Tenant ID** and
  **User ID**, stored in cookies so the server-side proxy can read them per request.
  Defaults `tenant_default` / `user_default`. Changing identity invalidates all queries.
- A typed client module (`lib/api.ts`) wraps `fetch('/api/backend/…')` and exposes one
  function per endpoint, returning the mirrored TS types.

## 5. Information architecture

Persistent left **sidebar** (app mark, nav, identity + settings at the bottom) and a main
content pane. A top bar carries the page title and a **health status dot** driven by
`GET /health` (green ok / red unreachable, with a banner when unreachable).

Routes:

- `/` — **Chat** (the hero)
- `/sources` — source list + create
- `/sources/[id]` — source detail: config, latest sync, documents
- `/documents/[id]` — document detail: chunks

## 6. Screens

### Chat (`/`)
- **Source picker:** chips/checkboxes populated from `GET /sources`; selection feeds
  `selected_source_ids`. Empty selection is allowed (backend decides behavior).
- **Thread:** client-side list of `{ role, content, citations?, grounded? }`. Send →
  optimistic user bubble + loading bubble → assistant bubble on response. Non-streaming.
- **Assistant message:** answer text, a **grounded** badge (accent/green when
  `grounded`, muted otherwise), and **citation chips** `[1] [2]…` that expand to show
  title / URI / source id from `citations[]`.
- **New conversation** clears the thread and the stored `conversation_id`.

### Sources (`/sources`)
- **Card grid:** name, type, `enabled`, sync mode. Per card: **Sync now** and **Open**.
  (The backend exposes no last-sync field on a source and no "list jobs for source"
  endpoint, so cards do not show historical sync status. A card reflects live status only
  while a sync it just triggered is in flight.)
- **New source dialog:** choose `source_type`, then a **guided form** for the common types
  (`local_path`: path, recursive, include globs; `url`: url(s)) with an **Advanced (raw
  JSON)** toggle that edits `config` directly to cover every other type. Sync policy = a
  `SyncMode` dropdown + `enabled` toggle. Submits `POST /sources`, invalidates the list.
- **Empty state:** a purposeful "no sources yet" panel with a create CTA.

### Source detail (`/sources/[id]`)
- Header: name, type, config summary, **Sync now**.
- **Latest sync:** **Sync now** → `POST /sources/{id}/sync`, then **polls**
  `GET /sync-jobs/{id}` (TanStack Query `refetchInterval` until terminal status), showing
  live status, `stats`, and any `errors`. The most recent `sync_job_id` per source is
  remembered in `localStorage` so the latest sync result survives a reload. There is no
  backend endpoint for full sync history, so only this latest job is shown.
- **Documents** list from `GET /sources/{id}/documents` (title, uri, mime, last seen);
  each row links to `/documents/[id]`.

### Document detail (`/documents/[id]`)
- Metadata header (title, uri, mime, content hash, metadata).
- Ordered **chunks** from `GET /documents/{id}/chunks` rendered as readable cards
  (chunk index + monospace text + metadata).

## 7. Visual direction — "Soft modern SaaS," executed with intent

- Off-white canvas, white rounded cards with soft, low-contrast shadows.
- One **accent color** used sparingly (primary actions, active nav, grounded badge);
  neutral grays for everything else.
- Sans-serif throughout with a clear type scale; monospace reserved for IDs and chunk text.
- Generous spacing, consistent radius, pill buttons. Distinctiveness comes from restraint,
  hierarchy, and considered empty/loading states — not decoration.
- Light theme only for v1.

## 8. Data flow, errors, empty/loading states

- Reads: component → `lib/api.ts` → TanStack Query → Next proxy → FastAPI. Mutations
  (create source, sync, chat) invalidate the relevant query keys.
- **Errors:** proxy normalizes upstream errors; UI shows **toasts** for actions and inline
  **retry** affordances for failed loads. Backend-unreachable shows a top banner.
- **Loading:** skeletons for lists, a spinner bubble for chat, disabled+spinner buttons for
  in-flight mutations.
- **Empty states:** explicit panels for no sources, empty conversation, no documents, no
  chunks.

## 9. Components & boundaries

- `lib/api.ts` — typed endpoint functions (single source of truth for HTTP).
- `lib/types.ts` — TS mirrors of the backend schemas/enums.
- `app/api/backend/[...path]/route.ts` — the proxy (only place that knows `BACKEND_URL`).
- `hooks/` — `useSources`, `useSource`, `useSyncJob` (polling), `useDocuments`,
  `useChunks`, `useHealth`, `useChat` (client-side thread reducer + send mutation).
- `components/ui/` — primitives. `components/chat/`, `components/sources/`,
  `components/documents/` — feature components.
- Each unit has one purpose and a narrow interface; feature components never call `fetch`
  directly — they go through hooks/`lib/api.ts`.

## 10. Testing

- Vitest + Testing Library. Targets: the chat thread reducer (append, citations, new
  conversation), citation chip rendering, the source-create form (guided ↔ raw JSON), and
  the sync-poll hook (polls until terminal, surfaces errors).
- The proxy/`lib/api.ts` is mocked in tests; no live backend required.
- TypeScript strict, ESLint, Prettier all green.

## 11. Out of scope (v1)

- Real authentication (identity is header-based only).
- Streaming chat responses (backend returns a single payload).
- Dark theme.
- Editing/deleting sources (backend exposes no update/delete) — create + sync + read only.
- OpenAPI-generated client (types are hand-written; can be added later).

## 12. Open questions / assumptions

- Assumes the backend runs locally at `http://127.0.0.1:8000`; configurable via
  `BACKEND_URL`.
- Assumes empty `selected_source_ids` is an acceptable request to `/chat`.
- Source `config` guided forms cover `local_path` and `url`; all other types use the raw
  JSON editor in v1.
