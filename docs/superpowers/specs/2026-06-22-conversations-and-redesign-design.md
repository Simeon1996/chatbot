# Conversations + Full Visual Overhaul — Design

- **Date:** 2026-06-22
- **Status:** Approved (pending spec review)
- **Repo:** `/home/ubuntu/Documents/personal/chatbot` (frontend), branch `feat/frontend-console`
- **Backend:** `~/PycharmProjects/ChatBot` (FastAPI), now exposes conversation endpoints

## 1. Goal

Two things, delivered together:

1. **Incorporate conversations.** The backend now persists and exposes conversations. Surface them as a first-class part of the chat experience: a conversation rail, the ability to start a new conversation, open a past one (fully rehydrated), and continue it.
2. **A better, cohesive visual design across the whole console** — a full overhaul in a *refined soft-modern (light)* direction that evolves (not replaces) the existing token system and hand-rolled primitives.

The existing **CitationPills** treatment (cited document titles as pills → `/documents/[id]`) is the established direction and is preserved.

## 2. Backend contract (what we consume)

Identity and the no-CORS proxy are unchanged: the browser calls `/api/backend/<path>`; the Next proxy injects `X-Tenant-Id` / `X-User-Id`. New + relevant endpoints:

| Method & path | Response |
| --- | --- |
| `POST /chat` (unchanged) | `{ conversation_id, answer, citations[], grounded }` |
| `GET /chat/conversations` | `ConversationSummary[]`, sorted by `updated_at` desc (server-side) |
| `GET /chat/conversations/{id}` | `ConversationDetail`; **404** if not found |

Shapes (mirrored as TS types):

- `ConversationSummary`: `conversation_id, title, created_at, updated_at, message_count, selected_source_ids: string[], sources: Citation[]`
- `ConversationMessage`: `id, role: "user" | "assistant" | "system", content, created_at, metadata: Record<string, unknown>`
- `ConversationDetail = ConversationSummary & { messages: ConversationMessage[] }`
- `Citation`: `document_id, source_id, uri, title` — **`page_number` has been removed** from the backend.

Storage facts that the frontend relies on:
- `title` = first user message, truncated (server-computed).
- Assistant message `metadata` carries `{ citations: Citation[], grounded: boolean }`.
- User message `metadata` carries `{ selected_source_ids: string[] }`.
- There are **no rename or delete** endpoints for conversations.

## 3. Decisions (approved)

- **Routing:** one chat page driven by a `?c=<id>` search param. No param = new conversation; present = load that conversation. (Not a `/c/[id]` dynamic route.)
- **Source scoping:** a compact **"Sources" popover** next to the composer (chip shows "N sources", opens a checklist), replacing the always-visible source-chip row. Pre-fills from a loaded conversation's `selected_source_ids`.
- **Shell:** global nav collapses to a slim **~64px icon rail** (Chat, Sources; identity/settings + health pinned at bottom).
- **Aesthetic:** refined soft-modern, **light only**, evolving existing `@theme` tokens; crisper type baseline via `next/font` (Inter).
- **Breadth:** full overhaul — every screen restyled to the refined system; structure/behavior preserved except where noted.

## 4. Architecture

### 4.1 Data layer
- `lib/types.ts`: add `ConversationSummary`, `ConversationMessage`, `ConversationDetail`; remove `page_number` from `Citation` (and any now-dead references).
- `lib/api.ts`: add `listConversations(): Promise<ConversationSummary[]>` (`GET chat/conversations`) and `getConversation(id): Promise<ConversationDetail>` (`GET chat/conversations/${id}`).
- `lib/query-keys.ts`: add `conversations: ["conversations"]` and `conversation: (id) => ["conversations", id]`.
- `hooks/useConversations.ts`, `hooks/useConversation.ts`: thin TanStack Query wrappers (`useConversation` enabled only when an id is set).

### 4.2 Conversation → thread mapper
`lib/conversation.ts` → `messagesFromConversation(detail: ConversationDetail): ChatMessage[]`:
- `user` → `{ role: "user", content }`
- `assistant` → `{ role: "assistant", content, citations: metadata.citations ?? [], grounded: metadata.grounded ?? false }`
- `system` → skipped in v1.
- Message `id` uses the server `message.id` (stable keys).
Defensive about missing/oddly-typed metadata (falls back to `[]` / `false`).

### 4.3 Chat state machine (`hooks/useChat.ts`, reworked)
`useChat(conversationId: string | null)` owns the active thread:
- **State:** `{ conversationId, messages: ChatMessage[] }`.
- **Hydration:** when `conversationId` is set, the page passes the loaded `ConversationDetail` (via `useConversation`) and `useChat` hydrates the thread (a `load` action). Hydration fires **only when the selected id changes** — the hook records the last-hydrated id and hydrates when detail for a *new* id first becomes available. It does **not** re-hydrate on subsequent refetches of the same id, so a background detail refresh never clobbers the live thread. Switching id or going to "new" resets the thread.
- **Generation guard:** an internal counter bumped on every conversation switch / reset and captured at send time. Late `chat` responses (or stale hydrations) whose generation no longer matches are **dropped** — this fixes the carryover reset-race and prevents cross-conversation bleed.
- **send(content, sourceIds):** optimistic user + pending bubble → `POST /chat` → on success replace pending with the assistant answer (citations + grounded). On error, replace pending with an error bubble (message from the normalized proxy error).
- **New-conversation flow:** when a send creates a conversation (no prior id), seed the `qk.conversation(newId)` cache with the known state, `router.replace` to `?c=<newId>`, and invalidate `qk.conversations` so the rail updates. Continuing an existing conversation invalidates `qk.conversations` (title/count/time change) after success; the active conversation's detail (`qk.conversation(id)`) may be invalidated freely because hydration is id-change-gated and will not re-fire for the id already on screen — the reducer remains the live source of truth for the visible thread.

`chatReducer` stays a pure, separately tested function; routing/cache side effects live in the hook/page, not the reducer.

### 4.4 Routing & layout
- `app/page.tsx` (chat) is a client page. The search-param read is wrapped in a `<Suspense>` boundary (Next 15 requirement for `useSearchParams`).
- The chat route renders the **three-pane** body: the global icon rail (from the root layout) + a `ConversationRail` + the thread/composer column. Sources/Documents pages render only the icon rail + their content (no conversation rail).

## 5. Screens

### 5.1 Chat (`/`, optional `?c=<id>`)
- **ConversationRail (~280px):** a prominent **+ New chat**; a list of conversations (title truncated, relative `updated_at`, faint `message_count`/source hint); active item highlighted; loading skeletons; "No conversations yet" empty state. Item click → `?c=<id>`; New → clear `?c` + reset.
- **Thread:** refined `MessageBubble` (user/assistant/pending/error), grounded `Badge`, **CitationPills** unchanged in behavior. Hydrated threads look identical to live ones.
- **Composer:** textarea (Enter to send, Shift+Enter newline) + a compact **SourceSelector** popover ("N sources" → checklist of `useSources()` results). Defaults to the loaded conversation's `selected_source_ids`; for a new chat, empty (allowed by backend). Disabled/spinner while sending.

### 5.2 Sources (`/sources`) & Create dialog
Restyled to the refined system (cards, header, spacing, depth). Behavior unchanged: list with loading/error/empty states, "New source" dialog with guided fields (`local_path`, `url`) + Advanced raw-JSON for other types, sync-mode select.

### 5.3 Source detail (`/sources/[id]`)
Restyled. **Folded carryover fix:** invalidate `qk.documents(sourceId)` when the polled sync job reaches a successful terminal status (currently it only invalidates when the sync is *triggered*, so the documents list goes stale until reload).

### 5.4 Document detail (`/documents/[id]`)
Restyled chunk cards/metadata. Behavior unchanged.

## 6. Design system refinements (`app/globals.css` `@theme`, primitives)
- Tighter, deliberate **type scale**; `next/font` (Inter) for a crisper baseline.
- Refined neutral palette (canvas/card/ink/muted/line), refined **iris accent**, a slightly richer **elevation** scale, consistent radii, more confident spacing/whitespace.
- The hand-rolled `components/ui/*` primitives are **restyled, not replaced**. No new component library. Light theme only.

## 7. Carryover fixes folded in
- **Chat reset/switch race** → resolved by the generation guard in §4.3 (directly required by conversation switching).
- **Sync → documents refresh** → §5.3.
Other previously-noted minors (shared `errorMessage` helper, `CreateSourceDialog` reset-on-open, `TERMINAL_SYNC_STATUSES` readonly) are **optional** small cleanups; include them opportunistically where a file is already being touched, but they are not required by this work.

## 8. Out of scope (v1)
- Conversation **rename / delete / search** (no backend support).
- Streaming responses (backend returns a single payload).
- Dark theme.
- Real auth (identity stays header/cookie based).
- Source edit/delete (no backend support).

## 9. Testing
- `messagesFromConversation` (user/assistant/system, metadata recovery, missing-metadata fallbacks).
- `useChat` generation guard + hydration (stale response dropped after switch/reset; hydration loads a thread).
- `useConversations` / `useConversation` (fetch, enabled gating).
- `ConversationRail` (renders items, active state, empty state).
- Update `useChat` reducer and `MessageBubble` tests for reworked shapes; keep CitationPills tests green.
- Final gate: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` all green.

## 10. Assumptions
- `useSearchParams` is wrapped in `<Suspense>` per Next 15.
- Empty `selected_source_ids` remains an acceptable `/chat` request.
- Conversations are scoped to the active identity; changing identity invalidates `qk.conversations` (the existing `useIdentity` invalidates all queries).
- The chat page is the app's home route (`/`); the icon rail's "Chat" points there.
