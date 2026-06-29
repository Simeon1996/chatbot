# Demo Mode — Design

Date: 2026-06-29

## Goal

Let a client experience the full RAG ChatBot Console — chat with citations,
conversations, sources, sync, documents, chunks, raw document content — **without
running the FastAPI backend and without setting up any AI integration**. A demo
build runs entirely in the browser against a seeded corpus, including a
deterministic (no-AI) retrieval-grounded chat engine.

## Activation

A single build-time flag, `NEXT_PUBLIC_DEMO_MODE`, switches the app into demo mode.

- `NEXT_PUBLIC_DEMO_MODE=1` (or `true`) → fully client-side demo, backend never
  contacted.
- unset / anything else → behavior is **exactly as today** (browser →
  `/api/backend/*` proxy → FastAPI).

Because `NEXT_PUBLIC_*` is inlined at build time, this is a compile-time constant —
ideal for a dedicated, standalone demo deployment. Documented in `.env.example`
and the README.

## Interception point

The entire client data layer funnels through the `api` object in `lib/api.ts`.
That is the single swap point:

```ts
// lib/api.ts
export const api = IS_DEMO ? demoApi : realApi;
```

- `realApi` — today's implementation, moved verbatim (it still calls
  `/api/backend/<path>` and is proxied to FastAPI). Unchanged behavior when the
  flag is off.
- `demoApi` — new in-browser implementation satisfying the **exact same method
  contract** (`health`, `listSources`, `getSource`, `createSource`, `syncSource`,
  `getSyncJob`, `listDocuments`, `listChunks`, `getDocumentContent`, `chat`,
  `listConversations`, `getConversation`).

Every hook, component, and page only ever touches `api.*`, so none of them change.
The proxy route (`app/api/backend/[...path]/route.ts`) stays intact and is simply
never called in demo mode. A demo build therefore needs no backend and can deploy
as a pure frontend.

## Modules (`lib/demo/`)

Each module does one thing, with a well-defined interface.

### `lib/demo/config.ts`
- `IS_DEMO` — `process.env.NEXT_PUBLIC_DEMO_MODE === "1" || === "true"`.
- `DEMO_STORAGE_KEY` (e.g. `cb_demo_state_v1`) and a state version.
- `DEMO_LATENCY_MS` — simulated latency (~250ms) so loading states/skeletons show.

### `lib/demo/seed.ts`
The fictional SaaS corpus as plain data + a `buildSeedState()` factory.

- Theme: a made-up product (e.g. "Northwind"), as a small **multi-document help
  center** plus a couple of other sources so the Sources/Documents UI looks
  populated and varied.
- Sources (mix of types): e.g. a `url` website source, a `local_path`/`s3` docs
  source, a `notion` space. Each with a sensible `config` and a `sync_policy`.
- Documents: each has a real `title`, `uri`, `mime_type`, and full `text`. Use
  text-renderable mime types (markdown, html, json, plain text) so the existing
  readers render them inline — no fake binary files.
- Chunks: derived from each document's `text` (split into paragraphs/sections),
  carrying `metadata` (title, uri, mime_type) consistent with the document.
- 1–2 example conversations pre-seeded so the chat rail is not empty on first load.

### `lib/demo/store.ts`
Persistent demo state.

- Loads from `localStorage[DEMO_STORAGE_KEY]`; seeds from `buildSeedState()` on
  first load or version mismatch.
- Keeps an in-memory mirror for synchronous reads; writes through to
  `localStorage` on every mutation.
- SSR-safe (guards `typeof window`).
- Holds: sources, sync policies, documents, chunks, conversations, messages,
  sync jobs.
- `resetDemo()` wipes back to seed.

### `lib/demo/retrieval.ts`
The no-AI chat engine. Pure functions over the store's chunks.

- Tokenize the question (lowercase, split, drop stopwords).
- Score each chunk by keyword/term overlap with the question, scoped to
  `selected_source_ids` (or all sources when the selection is empty).
- Take top-k chunks; build `Citation[]` from the owning documents (dedup by
  document).
- Compose a templated answer that quotes/summarizes the top chunks.
- If the best score is below a threshold → return an honest "I couldn't find
  anything about that in the connected sources" answer with `grounded: false`.
- Otherwise `grounded: true`.
- Deterministic: same question + corpus → same answer.

### `lib/demo/api.ts`
`demoApi` implements every `api` method against `store` + `retrieval`, each with
`DEMO_LATENCY_MS` simulated delay.

- `health()` → `{ status: "ok", registered_source_types: [<all SourceType>] }`.
- `listSources()` / `getSource(id)` → from store.
- `createSource(input)` → inserts a source (and sync policy if provided), returns it.
- `syncSource(id)` → creates a `pending` sync job, returns `ManualSyncResult`
  with its id; records the job in the store.
- `getSyncJob(id)` → advances the job lifecycle based on elapsed time since
  creation: `pending → running → success`, filling realistic `stats` (e.g.
  `documents_indexed`). On the first successful sync of a freshly created source,
  "discovers" a new document (+chunks) so the documents list visibly grows.
- `listDocuments(sourceId)` / `listChunks(documentId)` → from store.
- `getDocumentContent(documentId)` → builds a `Blob` from the document's seeded
  `text` with the correct `contentType` and a `filename`, returns
  `DocumentContentBlob`. Existing readers (markdown/html/json/text) render it
  inline.
- `chat(input)` → runs retrieval; creates the conversation if
  `conversation_id` is null (title derived from the first user message);
  appends user + assistant messages (assistant `metadata` carries `citations`
  and `grounded`, matching `messagesFromConversation`); returns `ChatResult`.
- `listConversations()` → summaries from store (message_count, timestamps,
  selected_source_ids, sources/citations).
- `getConversation(id)` → detail with messages.

## Capability parity matrix

| Feature | Demo behavior |
|---|---|
| chat | retrieval-grounded answer + real citations + honest `grounded`; persisted |
| conversations list/detail | from store; title from first user message; counts/timestamps/selection maintained; 1–2 seeded |
| sources list/get/create | store CRUD; create honors `sync_policy` |
| sync + sync-job polling | `pending→running→success` over polls with realistic `stats`; first sync of a new source adds a document |
| documents / chunks | from store |
| document content (blob) | `Blob` from seeded text with correct content-type + filename; renders inline |
| health | `ok` + all registered source types → OfflineBanner hidden, HealthDot green |
| identity | Settings still works; one shared demo dataset (multi-tenant isolation is a non-goal) |

## UI touches (minimal)

- **Document "Open" link**: `RawDocumentContent` references the
  `/documents/:id/content` route handler, which redirects to the proxy — dead with
  no backend. In demo mode, fall back to the in-memory object URL it already
  creates from the blob (opens in a new tab). One contained conditional (e.g. the
  document detail page passes `contentUrl=undefined` in demo, and
  `RawDocumentContent` uses `objectUrl` as the href fallback).
- **Demo indicator + reset**: in the existing `SettingsPopover`, show a "Demo"
  badge and a "Reset demo data" button only when `IS_DEMO`, calling
  `resetDemo()` then invalidating React Query so the UI reflects the reseed.

## Testing

Unit tests (Vitest, matching existing patterns):

- `retrieval`: grounded vs not, source scoping, top-k, determinism.
- `store`: seed on first load, persist across reload (mock `localStorage`),
  `resetDemo()`.
- `demoApi`: create→appears in list; sync→job reaches `success` and adds a
  document; chat→persists conversation and returns citations; getDocumentContent→
  correct blob content-type.

Existing `api`/`proxy` tests stay green because tests run with the flag off
(`realApi`). Demo tests import `demoApi`/modules directly.

## Non-goals (YAGNI)

- No real vector embeddings — keyword retrieval is enough and deterministic.
- No multi-tenant isolation in the demo dataset.
- No fake binary `docx`/`doc`/`pdf` files in the seed (those readers remain
  available, just unused by the seed).
- No streaming (matches current backend, which returns the full reply in one
  request).
