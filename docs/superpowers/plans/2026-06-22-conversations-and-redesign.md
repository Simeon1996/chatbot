# Conversations + Visual Overhaul Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add server-backed conversations (rail + load/continue) to the chat and apply a cohesive refined soft-modern visual overhaul across the whole console.

**Architecture:** Conversations come from `GET /chat/conversations` and `GET /chat/conversations/{id}` through the existing Next proxy. A reworked `useChat(routeConversationId, detail)` state machine hydrates a thread on id-change and uses a generation guard to drop stale/cross-conversation responses (also fixing the old reset race). The chat page is one client route driven by a `?c=<id>` search param, laid out as a three-pane (icon rail + conversation rail + thread). Most of the visual lift comes from refined `@theme` tokens + Inter, which the existing hand-rolled primitives inherit automatically.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript strict, Tailwind CSS v4, @tanstack/react-query v5, lucide-react, `next/font`, Vitest + Testing Library.

## Global Constraints

- Version floors: next `^15.1`, react `^19`, @tanstack/react-query `^5`, tailwindcss `^4`, vitest `^2`, typescript `^5` (strict). ESLint + Prettier must pass.
- Browser never calls FastAPI directly — only `/api/backend/<path>` (the proxy). Only `app/api/backend/[...path]/route.ts` and `lib/proxy.ts` read `BACKEND_URL`.
- Feature components never call `fetch` directly — go through hooks → `lib/api.ts`.
- Backend conversation endpoints: `GET chat/conversations` → `ConversationSummary[]` (server-sorted by `updated_at` desc); `GET chat/conversations/{id}` → `ConversationDetail` (404 if missing).
- Assistant message `metadata` carries `{ citations: Citation[], grounded: boolean }`; user message `metadata` carries `{ selected_source_ids: string[] }`.
- `Citation` has no `page_number` (backend removed it). Fields: `document_id, source_id, uri, title` (all nullable).
- No conversation rename/delete/search; no source edit/delete; no streaming; light theme only.
- Routing: single chat page at `/`, conversation selected via `?c=<id>` search param. `useSearchParams` must be inside a `<Suspense>` boundary.
- Identity unchanged (cookies `cb_tenant_id`/`cb_user_id` via proxy). Keep the **CitationPills** behavior. Tailwind token utilities only (no hardcoded hex outside `@theme`).

---

## File Structure

```
lib/types.ts            # + ConversationSummary/Message/Detail; Citation loses page_number
lib/api.ts              # + listConversations, getConversation
lib/query-keys.ts       # + conversations, conversation(id)
lib/conversation.ts     # NEW: messagesFromConversation mapper
lib/time.ts             # NEW: relativeTime helper (for the rail)
hooks/useConversations.ts   # NEW
hooks/useConversation.ts    # NEW
hooks/useChat.ts        # reworked: load action, generation guard, hydration, send side-effects
components/layout/Sidebar.tsx        # reworked into slim icon rail (+ HealthDot)
components/layout/TopBar.tsx         # restyled (title only)
components/layout/SettingsPopover.tsx# icon-only trigger
components/chat/ConversationRail.tsx # NEW (presentational)
components/chat/SourceSelector.tsx   # NEW (popover multiselect)
components/chat/ChatComposer.tsx     # + sources selector slot, restyle
components/chat/ChatThread.tsx       # restyle, empty state copy
components/chat/MessageBubble.tsx    # restyle (behavior unchanged)
app/globals.css         # refined @theme tokens + base styles
app/layout.tsx          # Inter via next/font, icon-rail shell
app/page.tsx            # three-pane chat, ?c= routing, Suspense
app/sources/page.tsx              # restyle
app/sources/[id]/page.tsx         # restyle
app/documents/[id]/page.tsx       # restyle
components/sources/SyncPanel.tsx  # + invalidate documents on terminal-success
components/sources/SourceCard.tsx # restyle
components/documents/DocumentList.tsx, ChunkCard.tsx  # restyle
README.md               # mention conversations
```

---

### Task 1: Refined design tokens + Inter

**Files:**
- Modify: `app/globals.css`
- Modify: `app/layout.tsx` (font only; shell restructure happens in Task 4)

**Interfaces:**
- Produces: refined token utilities (same names: `canvas, card, ink, muted, line, accent, accent-fg, accent-soft, good/warn/bad (+soft)`), plus new `accent-hover`, radii `card/control/pill`, shadows `xs/soft/pop`. `--font-sans` resolves to Inter.

- [ ] **Step 1: Replace `app/globals.css` with the refined system**

```css
@import "tailwindcss";

@theme {
  --color-canvas: #f7f7f5;
  --color-card: #ffffff;
  --color-ink: #19181a;
  --color-muted: #6c6a72;
  --color-line: #e9e8e4;
  --color-accent: #5648d9;
  --color-accent-hover: #4a3ccb;
  --color-accent-fg: #ffffff;
  --color-accent-soft: #edecfb;
  --color-good: #15803d;
  --color-good-soft: #e7f6ec;
  --color-warn: #b45309;
  --color-warn-soft: #fdf1e3;
  --color-bad: #b91c1c;
  --color-bad-soft: #fbeaea;

  --radius-card: 14px;
  --radius-control: 9px;
  --radius-pill: 9999px;

  --shadow-xs: 0 1px 2px rgba(20, 18, 24, 0.05);
  --shadow-soft: 0 1px 2px rgba(20, 18, 24, 0.04), 0 12px 28px -18px rgba(20, 18, 24, 0.22);
  --shadow-pop: 0 12px 44px -12px rgba(20, 18, 24, 0.28);

  --font-sans: var(--font-inter), ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  --font-mono: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace;
}

html, body {
  background-color: var(--color-canvas);
  color: var(--color-ink);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

::selection {
  background: var(--color-accent-soft);
}
```

- [ ] **Step 2: Wire Inter in `app/layout.tsx`**

Add the import and apply the variable to `<html>`. Replace the existing import block + `<html lang="en">` opening; keep the rest of the file as-is for now (Task 4 restructures the body shell):

```tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { Sidebar } from "@/components/layout/Sidebar";
import { OfflineBanner } from "@/components/layout/OfflineBanner";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "RAG Console",
  description: "Console for the Extensible RAG ChatBot",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <Providers>
          <div className="flex">
            <Sidebar />
            <div className="flex h-screen flex-1 flex-col overflow-hidden">
              <OfflineBanner />
              {children}
            </div>
          </div>
        </Providers>
      </body>
    </html>
  );
}
```

- [ ] **Step 3: Verify the suite still passes (tokens are backward-compatible names)**

Run: `npm test && npm run typecheck && npm run build`
Expected: all green; build downloads/links the Inter font without error.

- [ ] **Step 4: Commit**

```bash
git add app/globals.css app/layout.tsx
git commit -m "feat: refine design tokens and add Inter font"
```

---

### Task 2: Conversations data layer + thread mapper

**Files:**
- Modify: `lib/types.ts` (add conversation types; remove `page_number`)
- Modify: `lib/api.ts`, `lib/query-keys.ts`
- Create: `lib/conversation.ts`, `lib/conversation.test.ts`
- Create: `hooks/useConversations.ts`, `hooks/useConversation.ts`
- Modify: `components/chat/MessageBubble.test.tsx` (drop `page_number` from fixture)

**Interfaces:**
- Consumes: existing `request<T>`, `qk`, `useQuery`.
- Produces:
  - Types `ConversationSummary`, `ConversationMessage`, `ConversationDetail`; `Citation` without `page_number`.
  - `api.listConversations(): Promise<ConversationSummary[]>`, `api.getConversation(id): Promise<ConversationDetail>`.
  - `qk.conversations`, `qk.conversation(id)`.
  - `messagesFromConversation(detail: ConversationDetail): ChatMessage[]` (skips `system`, recovers citations/grounded from metadata).
  - `useConversations()`, `useConversation(id: string | null)`.

- [ ] **Step 1: Update `lib/types.ts`**

Replace the `Citation` interface (remove `page_number`) and append the conversation types:

```ts
export interface Citation {
  document_id: string | null;
  source_id: string | null;
  uri: string | null;
  title: string | null;
}

export interface ConversationSummary {
  conversation_id: string;
  title: string;
  created_at: string;
  updated_at: string;
  message_count: number;
  selected_source_ids: string[];
  sources: Citation[];
}

export interface ConversationMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  created_at: string;
  metadata: Record<string, unknown>;
}

export interface ConversationDetail extends ConversationSummary {
  messages: ConversationMessage[];
}
```

- [ ] **Step 2: Add API + query keys**

In `lib/api.ts`, add to the `api` object (and to the type import line add `ConversationSummary, ConversationDetail`):

```ts
  listConversations: () => request<ConversationSummary[]>("chat/conversations"),
  getConversation: (id: string) => request<ConversationDetail>(`chat/conversations/${id}`),
```

In `lib/query-keys.ts`, add inside `qk`:

```ts
  conversations: ["conversations"] as const,
  conversation: (id: string) => ["conversations", id] as const,
```

- [ ] **Step 3: Write the failing mapper test**

`lib/conversation.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { messagesFromConversation } from "./conversation";
import type { ConversationDetail } from "./types";

function detail(messages: ConversationDetail["messages"]): ConversationDetail {
  return {
    conversation_id: "c1", title: "t", created_at: "", updated_at: "",
    message_count: messages.length, selected_source_ids: [], sources: [], messages,
  };
}

describe("messagesFromConversation", () => {
  it("maps user and assistant messages, recovering citations and grounded from metadata", () => {
    const out = messagesFromConversation(
      detail([
        { id: "m1", role: "user", content: "hi", created_at: "", metadata: { selected_source_ids: ["s1"] } },
        { id: "m2", role: "assistant", content: "hello", created_at: "", metadata: {
          grounded: true, citations: [{ document_id: "d1", source_id: "s1", uri: "u", title: "Doc" }],
        } },
      ]),
    );
    expect(out).toHaveLength(2);
    expect(out[0]).toEqual({ id: "m1", role: "user", content: "hi" });
    expect(out[1]).toMatchObject({ id: "m2", role: "assistant", content: "hello", grounded: true });
    expect(out[1]).toMatchObject({ citations: [{ document_id: "d1", title: "Doc" }] });
  });

  it("defaults grounded to false and citations to [] when metadata is missing or wrong-typed", () => {
    const out = messagesFromConversation(
      detail([{ id: "m1", role: "assistant", content: "x", created_at: "", metadata: {} }]),
    );
    expect(out[0]).toMatchObject({ role: "assistant", grounded: false, citations: [] });
  });

  it("skips system messages", () => {
    const out = messagesFromConversation(
      detail([{ id: "m1", role: "system", content: "sys", created_at: "", metadata: {} }]),
    );
    expect(out).toHaveLength(0);
  });
});
```

- [ ] **Step 4: Run it — verify it fails**

Run: `npm test -- lib/conversation.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 5: Implement `lib/conversation.ts`**

```ts
import type { ChatMessage } from "@/hooks/useChat";
import type { Citation, ConversationDetail } from "@/lib/types";

function toCitations(value: unknown): Citation[] {
  return Array.isArray(value) ? (value as Citation[]) : [];
}

export function messagesFromConversation(detail: ConversationDetail): ChatMessage[] {
  const out: ChatMessage[] = [];
  for (const m of detail.messages) {
    if (m.role === "user") {
      out.push({ id: m.id, role: "user", content: m.content });
    } else if (m.role === "assistant") {
      out.push({
        id: m.id,
        role: "assistant",
        content: m.content,
        citations: toCitations(m.metadata?.citations),
        grounded: m.metadata?.grounded === true,
      });
    }
    // system messages are skipped in v1
  }
  return out;
}
```
(The `import type { ChatMessage }` is type-only — erased at build, so no runtime cycle with `useChat`.)

- [ ] **Step 6: Implement the hooks**

`hooks/useConversations.ts`:
```ts
"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";

export function useConversations() {
  return useQuery({ queryKey: qk.conversations, queryFn: api.listConversations });
}
```

`hooks/useConversation.ts`:
```ts
"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";

export function useConversation(id: string | null) {
  return useQuery({
    queryKey: id ? qk.conversation(id) : ["conversations", "none"],
    queryFn: () => api.getConversation(id as string),
    enabled: !!id,
  });
}
```

- [ ] **Step 7: Fix the now-broken MessageBubble fixture**

In `components/chat/MessageBubble.test.tsx`, remove `, page_number: 2` from the citation object literal (the `Citation` type no longer has it, so it would fail typecheck).

- [ ] **Step 8: Run tests + typecheck**

Run: `npm test -- lib/conversation.test.ts && npm run typecheck`
Expected: mapper 3/3 pass; typecheck clean (no remaining `page_number` references).

- [ ] **Step 9: Commit**

```bash
git add lib/ hooks/useConversations.ts hooks/useConversation.ts components/chat/MessageBubble.test.tsx
git commit -m "feat: add conversations data layer and thread mapper"
```

---

### Task 3: Rework `useChat` (load action, generation guard, hydration, send side-effects)

**Files:**
- Modify: `hooks/useChat.ts`
- Modify: `hooks/useChat.test.ts` (add `load` reducer test)
- Create: `hooks/useChat.guard.test.tsx` (hook-level generation-guard test)

**Interfaces:**
- Consumes: `api.chat`, `qk`, `messagesFromConversation`, `useRouter`, `useQueryClient`.
- Produces:
  - `ChatMessage` (unchanged union), `ChatState`, `ChatAction` (+ `load`).
  - `chatReducer(state, action)` with `load` → `{ conversationId, messages }`.
  - `useChat(routeConversationId: string | null, detail?: ConversationDetail)` → `{ state, send, isSending }`. Hydrates on id-change only; drops stale responses via a generation ref; on new-conversation success seeds nothing but `router.replace('/?c=<id>')` + invalidates `qk.conversations`; on existing success invalidates `qk.conversations` and `qk.conversation(id)`.

- [ ] **Step 1: Add the failing `load` reducer test**

Append to `hooks/useChat.test.ts`:
```ts
  it("loads a conversation, replacing state", () => {
    const sent = chatReducer(empty, { type: "send", id: "p1", content: "hi" });
    const next = chatReducer(sent, {
      type: "load",
      conversationId: "c9",
      messages: [{ id: "m1", role: "user", content: "old" }],
    });
    expect(next).toEqual({
      conversationId: "c9",
      messages: [{ id: "m1", role: "user", content: "old" }],
    });
  });
```

- [ ] **Step 2: Run it — verify it fails**

Run: `npm test -- hooks/useChat.test.ts`
Expected: FAIL (`load` not handled — TS/`exhaustive` or assertion failure).

- [ ] **Step 3: Replace `hooks/useChat.ts`**

```tsx
"use client";
import { useEffect, useReducer, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";
import { messagesFromConversation } from "@/lib/conversation";
import type { ChatResult, Citation, ConversationDetail } from "@/lib/types";

export type ChatMessage = { id: string } & (
  | { role: "user"; content: string }
  | { role: "assistant"; content: string; citations: Citation[]; grounded: boolean }
  | { role: "pending" }
  | { role: "error"; content: string }
);

export interface ChatState {
  conversationId: string | null;
  messages: ChatMessage[];
}

export type ChatAction =
  | { type: "send"; id: string; content: string }
  | { type: "receive"; result: ChatResult }
  | { type: "error"; message: string }
  | { type: "load"; conversationId: string; messages: ChatMessage[] }
  | { type: "reset" };

function replacePending(messages: ChatMessage[], replacement: ChatMessage): ChatMessage[] {
  const idx = messages.findIndex((m) => m.role === "pending");
  if (idx === -1) return [...messages, replacement];
  const copy = messages.slice();
  copy[idx] = replacement;
  return copy;
}

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "send":
      return {
        ...state,
        messages: [
          ...state.messages,
          { id: action.id, role: "user", content: action.content },
          { id: `${action.id}-pending`, role: "pending" },
        ],
      };
    case "receive":
      return {
        ...state,
        conversationId: action.result.conversation_id,
        messages: replacePending(state.messages, {
          id: `${action.result.conversation_id}-${state.messages.length}`,
          role: "assistant",
          content: action.result.answer,
          citations: action.result.citations,
          grounded: action.result.grounded,
        }),
      };
    case "error":
      return {
        ...state,
        messages: replacePending(state.messages, {
          id: `err-${state.messages.length}`,
          role: "error",
          content: action.message,
        }),
      };
    case "load":
      return { conversationId: action.conversationId, messages: action.messages };
    case "reset":
      return { conversationId: null, messages: [] };
  }
}

export function useChat(routeConversationId: string | null, detail?: ConversationDetail) {
  const [state, dispatch] = useReducer(chatReducer, {
    conversationId: routeConversationId,
    messages: [],
  });
  const generation = useRef(0);
  const hydratedId = useRef<string | null>(null);
  const router = useRouter();
  const qc = useQueryClient();

  useEffect(() => {
    if (routeConversationId === null) {
      if (hydratedId.current !== null) {
        generation.current += 1;
        hydratedId.current = null;
        dispatch({ type: "reset" });
      }
      return;
    }
    if (routeConversationId !== hydratedId.current && detail) {
      generation.current += 1;
      hydratedId.current = routeConversationId;
      dispatch({
        type: "load",
        conversationId: routeConversationId,
        messages: messagesFromConversation(detail),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeConversationId, detail]);

  const mutation = useMutation({
    mutationFn: (vars: {
      content: string;
      sourceIds: string[];
      conversationId: string | null;
      generation: number;
    }) =>
      api.chat({
        message: vars.content,
        conversation_id: vars.conversationId,
        selected_source_ids: vars.sourceIds,
      }),
    onSuccess: (result, vars) => {
      if (vars.generation !== generation.current) return;
      const isNew = vars.conversationId === null;
      dispatch({ type: "receive", result });
      qc.invalidateQueries({ queryKey: qk.conversations });
      if (isNew) {
        hydratedId.current = result.conversation_id;
        router.replace(`/?c=${result.conversation_id}`);
      } else {
        qc.invalidateQueries({ queryKey: qk.conversation(result.conversation_id) });
      }
    },
    onError: (err: Error, vars) => {
      if (vars.generation !== generation.current) return;
      dispatch({ type: "error", message: err.message });
    },
  });

  function send(content: string, sourceIds: string[]) {
    const id = `${Date.now()}`;
    dispatch({ type: "send", id, content });
    mutation.mutate({
      content,
      sourceIds,
      conversationId: state.conversationId,
      generation: generation.current,
    });
  }

  return { state, send, isSending: mutation.isPending };
}
```

- [ ] **Step 4: Run reducer tests — verify pass**

Run: `npm test -- hooks/useChat.test.ts`
Expected: PASS (5 tests incl. `load`).

- [ ] **Step 5: Write the generation-guard hook test**

`hooks/useChat.guard.test.tsx`:
```tsx
import { describe, it, expect, vi, afterEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useChat } from "./useChat";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

afterEach(() => vi.restoreAllMocks());

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("useChat generation guard", () => {
  it("drops a chat response that resolves after the conversation switches", async () => {
    let resolveChat: (v: unknown) => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveChat = resolve;
          }),
      ),
    );

    const { result, rerender } = renderHook(
      ({ id, detail }) => useChat(id, detail),
      { wrapper, initialProps: { id: null as string | null, detail: undefined as never } },
    );

    act(() => result.current.send("hi", []));
    expect(result.current.state.messages).toHaveLength(2); // user + pending

    // Switch to an existing conversation mid-flight (bumps generation via hydration)
    rerender({
      id: "c5",
      detail: {
        conversation_id: "c5", title: "t", created_at: "", updated_at: "",
        message_count: 1, selected_source_ids: [], sources: [],
        messages: [{ id: "m1", role: "user", content: "old", created_at: "", metadata: {} }],
      } as never,
    });
    await waitFor(() => expect(result.current.state.conversationId).toBe("c5"));

    // Now resolve the stale request — it must NOT append to the c5 thread
    await act(async () => {
      resolveChat({
        ok: true, status: 200,
        text: async () => JSON.stringify({ conversation_id: "cNEW", answer: "stale", citations: [], grounded: false }),
      });
      await Promise.resolve();
    });

    expect(result.current.state.conversationId).toBe("c5");
    expect(result.current.state.messages.some((m) => "content" in m && m.content === "stale")).toBe(false);
  });
});
```

- [ ] **Step 6: Run the guard test — verify pass**

Run: `npm test -- hooks/useChat.guard.test.tsx`
Expected: PASS. If it fails because the stale response still lands, the generation check in `onSuccess` is wrong — fix until green.

- [ ] **Step 7: Typecheck + commit**

Run: `npm run typecheck`
```bash
git add hooks/useChat.ts hooks/useChat.test.ts hooks/useChat.guard.test.tsx
git commit -m "feat: rework useChat with conversation load, hydration, and generation guard"
```

---

### Task 4: Shell — slim icon rail

**Files:**
- Modify: `components/layout/Sidebar.tsx` (becomes the icon rail)
- Modify: `components/layout/SettingsPopover.tsx` (icon-only trigger)
- Modify: `components/layout/TopBar.tsx` (title only)
- Test: `components/layout/HealthDot.test.tsx` (unchanged, keep green)

**Interfaces:**
- Consumes: `useIdentity`, `HealthDot`, lucide icons, `usePathname`.
- Produces: `Sidebar` rendering a ~64px icon rail (Chat `/`, Sources `/sources`, settings + health at the bottom). `TopBar({ title })` without the health dot.

- [ ] **Step 1: Replace `components/layout/Sidebar.tsx`**

```tsx
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageSquare, Database } from "lucide-react";
import { cn } from "@/lib/cn";
import { SettingsPopover } from "./SettingsPopover";
import { HealthDot } from "./HealthDot";

const nav = [
  { href: "/", label: "Chat", icon: MessageSquare },
  { href: "/sources", label: "Sources", icon: Database },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="flex h-screen w-16 flex-col items-center border-r border-line bg-card py-4">
      <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-control bg-accent text-sm font-semibold text-accent-fg">
        R
      </div>
      <nav className="flex flex-1 flex-col items-center gap-1">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              title={label}
              aria-label={label}
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-control transition",
                active ? "bg-accent-soft text-accent" : "text-muted hover:bg-canvas hover:text-ink",
              )}
            >
              <Icon className="h-5 w-5" />
            </Link>
          );
        })}
      </nav>
      <div className="flex flex-col items-center gap-3">
        <HealthDot compact />
        <SettingsPopover />
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Make `HealthDot` support a `compact` (dot-only) mode**

In `components/layout/HealthDot.tsx`, add an optional `compact` prop. When `compact`, render just the colored dot with a `title`/`aria-label` (no text). Keep the default (text) mode exactly as today so `HealthDot.test.tsx` still passes. Concretely, the component signature becomes `export function HealthDot({ compact = false }: { compact?: boolean })`; in compact mode return only the status `<span>` dot with `title={isLoading ? "Checking…" : ok ? "Connected" : "Offline"}` and `aria-label` the same.

- [ ] **Step 3: Make `SettingsPopover` trigger icon-only**

In `components/layout/SettingsPopover.tsx`, replace the full-width text button trigger with an icon button (keep the Dialog body unchanged):

```tsx
      <button
        onClick={() => setOpen(true)}
        title={`${identity.tenantId} / ${identity.userId}`}
        aria-label="Identity settings"
        className="flex h-10 w-10 items-center justify-center rounded-control text-muted hover:bg-canvas hover:text-ink"
      >
        <Settings className="h-5 w-5" />
      </button>
```

- [ ] **Step 4: Simplify `components/layout/TopBar.tsx` (title only)**

```tsx
export function TopBar({ title }: { title: string }) {
  return (
    <header className="flex items-center justify-between border-b border-line bg-canvas/80 px-8 py-4 backdrop-blur">
      <h1 className="text-base font-semibold tracking-tight">{title}</h1>
    </header>
  );
}
```

- [ ] **Step 5: Run tests + build**

Run: `npm test -- components/layout && npm run typecheck && npm run build`
Expected: HealthDot 2/2 pass; build green; sidebar renders as a 64px rail.

- [ ] **Step 6: Commit**

```bash
git add components/layout/
git commit -m "feat: convert sidebar to slim icon rail"
```

---

### Task 5: SourceSelector popover

**Files:**
- Create: `components/chat/SourceSelector.tsx`, `components/chat/SourceSelector.test.tsx`

**Interfaces:**
- Consumes: `Source` type, `cn`, lucide icons.
- Produces: `SourceSelector({ sources, selected, onToggle })` — a button showing "All sources" (when none selected) or "N selected"; clicking opens a checklist panel; each row toggles via `onToggle(id)`. Props: `sources: Source[]`, `selected: string[]`, `onToggle: (id: string) => void`.

- [ ] **Step 1: Write the failing test**

`components/chat/SourceSelector.test.tsx`:
```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SourceSelector } from "./SourceSelector";
import type { Source } from "@/lib/types";

const sources: Source[] = [
  { id: "s1", tenant_id: "t", name: "Handbook", source_type: "local_path", config: {}, sync_policy_id: null, enabled: true, created_at: "", updated_at: "", sync_policy: null },
  { id: "s2", tenant_id: "t", name: "Wiki", source_type: "url", config: {}, sync_policy_id: null, enabled: true, created_at: "", updated_at: "", sync_policy: null },
];

describe("SourceSelector", () => {
  it("shows All sources when nothing selected and toggles on click", async () => {
    const onToggle = vi.fn();
    render(<SourceSelector sources={sources} selected={[]} onToggle={onToggle} />);
    expect(screen.getByRole("button", { name: /all sources/i })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /all sources/i }));
    await userEvent.click(screen.getByText("Handbook"));
    expect(onToggle).toHaveBeenCalledWith("s1");
  });

  it("summarizes the selected count", () => {
    render(<SourceSelector sources={sources} selected={["s1", "s2"]} onToggle={() => {}} />);
    expect(screen.getByRole("button", { name: /2 sources/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run it — verify it fails**

Run: `npm test -- components/chat/SourceSelector.test.tsx`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement `components/chat/SourceSelector.tsx`**

```tsx
"use client";
import { useState } from "react";
import { Library, Check } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Source } from "@/lib/types";

export function SourceSelector({
  sources,
  selected,
  onToggle,
}: {
  sources: Source[];
  selected: string[];
  onToggle: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const label = selected.length === 0 ? "All sources" : `${selected.length} sources`;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-card px-3 py-1.5 text-xs font-medium text-muted hover:text-ink"
      >
        <Library className="h-3.5 w-3.5" />
        {label}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden />
          <div className="absolute bottom-full z-20 mb-2 max-h-64 w-64 overflow-y-auto rounded-card border border-line bg-card p-1 shadow-pop">
            {sources.length === 0 && (
              <p className="px-3 py-2 text-xs text-muted">No sources yet.</p>
            )}
            {sources.map((s) => {
              const on = selected.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onToggle(s.id)}
                  className="flex w-full items-center justify-between gap-2 rounded-control px-3 py-2 text-left text-sm hover:bg-canvas"
                >
                  <span className="truncate">{s.name}</span>
                  <Check className={cn("h-4 w-4 shrink-0", on ? "text-accent" : "text-transparent")} />
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Run the test — verify pass**

Run: `npm test -- components/chat/SourceSelector.test.tsx`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add components/chat/SourceSelector.tsx components/chat/SourceSelector.test.tsx
git commit -m "feat: add source selector popover for chat"
```

---

### Task 6: ConversationRail + relative-time helper

**Files:**
- Create: `lib/time.ts`, `lib/time.test.ts`
- Create: `components/chat/ConversationRail.tsx`, `components/chat/ConversationRail.test.tsx`

**Interfaces:**
- Consumes: `ConversationSummary`, `cn`, `next/link` or a click handler, lucide icons.
- Produces:
  - `relativeTime(iso: string, now?: Date): string` → e.g. `just now`, `5m`, `3h`, `2d`, or a date.
  - `ConversationRail({ conversations, activeId, isLoading, onNew, onSelect })` — presentational. Props: `conversations: ConversationSummary[]`, `activeId: string | null`, `isLoading: boolean`, `onNew: () => void`, `onSelect: (id: string) => void`.

- [ ] **Step 1: Write the failing time test**

`lib/time.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { relativeTime } from "./time";

const now = new Date("2026-06-22T12:00:00Z");

describe("relativeTime", () => {
  it("returns 'just now' under a minute", () => {
    expect(relativeTime("2026-06-22T11:59:30Z", now)).toBe("just now");
  });
  it("returns minutes", () => {
    expect(relativeTime("2026-06-22T11:45:00Z", now)).toBe("15m");
  });
  it("returns hours", () => {
    expect(relativeTime("2026-06-22T09:00:00Z", now)).toBe("3h");
  });
  it("returns days", () => {
    expect(relativeTime("2026-06-20T12:00:00Z", now)).toBe("2d");
  });
});
```

- [ ] **Step 2: Run it — verify it fails**

Run: `npm test -- lib/time.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement `lib/time.ts`**

```ts
export function relativeTime(iso: string, now: Date = new Date()): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const sec = Math.max(0, Math.floor((now.getTime() - then) / 1000));
  if (sec < 60) return "just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d`;
  return new Date(iso).toLocaleDateString();
}
```

- [ ] **Step 4: Run the time test — verify pass**

Run: `npm test -- lib/time.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Write the failing rail test**

`components/chat/ConversationRail.test.tsx`:
```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConversationRail } from "./ConversationRail";
import type { ConversationSummary } from "@/lib/types";

const convs: ConversationSummary[] = [
  { conversation_id: "c1", title: "Escalation policy", created_at: "", updated_at: new Date().toISOString(), message_count: 4, selected_source_ids: [], sources: [] },
  { conversation_id: "c2", title: "Onboarding", created_at: "", updated_at: new Date().toISOString(), message_count: 2, selected_source_ids: [], sources: [] },
];

describe("ConversationRail", () => {
  it("renders conversations and fires onSelect", async () => {
    const onSelect = vi.fn();
    render(<ConversationRail conversations={convs} activeId="c1" isLoading={false} onNew={() => {}} onSelect={onSelect} />);
    expect(screen.getByText("Escalation policy")).toBeInTheDocument();
    await userEvent.click(screen.getByText("Onboarding"));
    expect(onSelect).toHaveBeenCalledWith("c2");
  });

  it("fires onNew and shows empty state", async () => {
    const onNew = vi.fn();
    render(<ConversationRail conversations={[]} activeId={null} isLoading={false} onNew={onNew} onSelect={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: /new chat/i }));
    expect(onNew).toHaveBeenCalled();
    expect(screen.getByText(/no conversations yet/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 6: Run it — verify it fails**

Run: `npm test -- components/chat/ConversationRail.test.tsx`
Expected: FAIL (module not found).

- [ ] **Step 7: Implement `components/chat/ConversationRail.tsx`**

```tsx
"use client";
import { Plus, MessageSquare } from "lucide-react";
import { cn } from "@/lib/cn";
import { relativeTime } from "@/lib/time";
import { Skeleton } from "@/components/ui/Skeleton";
import type { ConversationSummary } from "@/lib/types";

export function ConversationRail({
  conversations,
  activeId,
  isLoading,
  onNew,
  onSelect,
}: {
  conversations: ConversationSummary[];
  activeId: string | null;
  isLoading: boolean;
  onNew: () => void;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="flex h-screen w-72 flex-col border-r border-line bg-card/40">
      <div className="p-3">
        <button
          onClick={onNew}
          className="flex w-full items-center justify-center gap-2 rounded-control bg-accent px-3 py-2 text-sm font-medium text-accent-fg transition hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" /> New chat
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-2 pb-3">
        {isLoading && (
          <div className="space-y-2 px-1">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-12" />)}
          </div>
        )}
        {!isLoading && conversations.length === 0 && (
          <div className="flex flex-col items-center gap-2 px-3 py-12 text-center text-muted">
            <MessageSquare className="h-5 w-5" />
            <p className="text-xs">No conversations yet</p>
          </div>
        )}
        {!isLoading &&
          conversations.map((c) => {
            const active = c.conversation_id === activeId;
            return (
              <button
                key={c.conversation_id}
                onClick={() => onSelect(c.conversation_id)}
                className={cn(
                  "mb-1 flex w-full flex-col gap-0.5 rounded-control px-3 py-2 text-left transition",
                  active ? "bg-accent-soft" : "hover:bg-canvas",
                )}
              >
                <span className={cn("truncate text-sm", active ? "font-medium text-accent" : "text-ink")}>
                  {c.title}
                </span>
                <span className="text-xs text-muted">
                  {relativeTime(c.updated_at)} · {c.message_count} msgs
                </span>
              </button>
            );
          })}
      </div>
    </div>
  );
}
```

- [ ] **Step 8: Run the rail test — verify pass**

Run: `npm test -- components/chat/ConversationRail.test.tsx`
Expected: PASS (2 tests).

- [ ] **Step 9: Commit**

```bash
git add lib/time.ts lib/time.test.ts components/chat/ConversationRail.tsx components/chat/ConversationRail.test.tsx
git commit -m "feat: add conversation rail and relative-time helper"
```

---

### Task 7: Three-pane chat page + routing + composer/thread restyle

**Files:**
- Modify: `app/page.tsx` (three-pane, `?c=` routing, Suspense)
- Modify: `components/chat/ChatComposer.tsx` (embed SourceSelector, restyle)
- Modify: `components/chat/ChatThread.tsx` (restyle/empty copy)
- Modify: `components/chat/MessageBubble.tsx` (restyle; behavior unchanged)
- Test: keep `MessageBubble.test.tsx`, `CitationPills.test.tsx` green

**Interfaces:**
- Consumes: `useChat`, `useConversation`, `useConversations`, `useSources`, `ConversationRail`, `SourceSelector`, `ChatThread`, `ChatComposer`, `useRouter`, `useSearchParams`.
- Produces: the chat experience. `ChatComposer({ onSend, disabled, sources, selected, onToggleSource })`.

- [ ] **Step 1: Restyle `components/chat/ChatComposer.tsx` to embed the source selector**

```tsx
"use client";
import { useState } from "react";
import { Send } from "lucide-react";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import { SourceSelector } from "./SourceSelector";
import type { Source } from "@/lib/types";

export function ChatComposer({
  onSend,
  disabled,
  sources,
  selected,
  onToggleSource,
}: {
  onSend: (text: string) => void;
  disabled: boolean;
  sources: Source[];
  selected: string[];
  onToggleSource: (id: string) => void;
}) {
  const [text, setText] = useState("");
  function submit() {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setText("");
  }
  return (
    <div className="rounded-card border border-line bg-card p-3 shadow-soft">
      <Textarea
        rows={1}
        value={text}
        placeholder="Ask your sources…"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
        className="max-h-40 resize-none border-0 px-1 shadow-none focus:border-0 focus-visible:ring-0"
      />
      <div className="mt-2 flex items-center justify-between">
        <SourceSelector sources={sources} selected={selected} onToggle={onToggleSource} />
        <Button onClick={submit} loading={disabled} disabled={disabled}>
          <Send className="h-4 w-4" /> Ask
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Restyle `components/chat/ChatThread.tsx`**

```tsx
"use client";
import { MessageSquare } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { MessageBubble } from "./MessageBubble";
import type { ChatMessage } from "@/hooks/useChat";

export function ChatThread({ messages }: { messages: ChatMessage[] }) {
  if (messages.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <EmptyState
          icon={<MessageSquare className="h-6 w-6" />}
          title="Ask your knowledge base"
          description="Choose sources below, then ask a question. Answers cite the documents they came from."
        />
      </div>
    );
  }
  return (
    <div className="space-y-5">
      {messages.map((m) => (
        <MessageBubble key={m.id} message={m} />
      ))}
    </div>
  );
}
```

- [ ] **Step 3: Restyle `components/chat/MessageBubble.tsx` (behavior unchanged)**

Keep the existing structure and the `CitationPills` usage; only refine classes. Replace the assistant/user bubble wrapper classes so assistant answers read as full-width prose and user turns as a soft accent bubble:

```tsx
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { CitationPills } from "./CitationPills";
import type { ChatMessage } from "@/hooks/useChat";

export function MessageBubble({ message }: { message: ChatMessage }) {
  if (message.role === "pending") {
    return (
      <div className="flex justify-start">
        <div className="rounded-card border border-line bg-card px-4 py-3 shadow-xs">
          <Spinner />
        </div>
      </div>
    );
  }

  const isUser = message.role === "user";
  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[680px] rounded-card px-4 py-3 text-sm leading-relaxed",
          isUser
            ? "bg-accent text-accent-fg"
            : "border border-line bg-card text-ink shadow-xs",
          message.role === "error" && "border-0 bg-bad-soft text-bad",
        )}
      >
        <p className="whitespace-pre-wrap">{message.content}</p>
        {message.role === "assistant" && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge tone={message.grounded ? "good" : "neutral"}>
              {message.grounded ? "grounded" : "ungrounded"}
            </Badge>
            <CitationPills citations={message.citations} />
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Replace `app/page.tsx` with the three-pane chat**

```tsx
"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ConversationRail } from "@/components/chat/ConversationRail";
import { ChatThread } from "@/components/chat/ChatThread";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { HealthDot } from "@/components/layout/HealthDot";
import { useChat } from "@/hooks/useChat";
import { useConversations } from "@/hooks/useConversations";
import { useConversation } from "@/hooks/useConversation";
import { useSources } from "@/hooks/useSources";

function ChatView() {
  const router = useRouter();
  const params = useSearchParams();
  const activeId = params.get("c");

  const { data: conversations = [], isLoading: railLoading } = useConversations();
  const { data: detail } = useConversation(activeId);
  const { data: sources = [] } = useSources();
  const { state, send, isSending } = useChat(activeId, detail);

  const [selected, setSelected] = useState<string[]>([]);
  useEffect(() => {
    setSelected(detail?.selected_source_ids ?? []);
  }, [activeId, detail]);

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  const title =
    conversations.find((c) => c.conversation_id === activeId)?.title ?? "New chat";

  return (
    <div className="flex flex-1 overflow-hidden">
      <ConversationRail
        conversations={conversations}
        activeId={activeId}
        isLoading={railLoading}
        onNew={() => router.push("/")}
        onSelect={(id) => router.push(`/?c=${id}`)}
      />
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b border-line bg-canvas/80 px-6 py-4 backdrop-blur">
          <h1 className="truncate text-base font-semibold tracking-tight">{title}</h1>
          <HealthDot />
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="mx-auto h-full max-w-3xl">
            <ChatThread messages={state.messages} />
          </div>
        </div>
        <div className="px-6 pb-6">
          <div className="mx-auto w-full max-w-3xl">
            <ChatComposer
              onSend={(text) => send(text, selected)}
              disabled={isSending}
              sources={sources}
              selected={selected}
              onToggleSource={toggle}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={null}>
      <ChatView />
    </Suspense>
  );
}
```

- [ ] **Step 5: Run chat tests + build**

Run: `npm test -- components/chat hooks/useChat && npm run typecheck && npm run build`
Expected: MessageBubble, CitationPills, SourceSelector, ConversationRail, useChat tests all pass; build green (no `useSearchParams` Suspense warning because it is wrapped).

- [ ] **Step 6: Commit**

```bash
git add app/page.tsx components/chat/
git commit -m "feat: three-pane chat with conversations rail and source selector"
```

---

### Task 8: Restyle Sources list + create dialog

**Files:**
- Modify: `app/sources/page.tsx`, `components/sources/SourceCard.tsx`
- (Behavior unchanged; `CreateSourceDialog` inherits refined tokens — no structural change.)

**Interfaces:** unchanged.

- [ ] **Step 1: Restyle `app/sources/page.tsx`**

Keep all logic/states; refine the container and header. Replace the header block so the page has a title row + description and a consistent max-width, and use `errorMessage` from a shared helper for resilience. First create the helper:

`lib/errors.ts`:
```ts
export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "Something went wrong.";
}
```

Then update `app/sources/page.tsx`: import `errorMessage` and `TopBar`; wrap content in `mx-auto max-w-5xl`; replace `(error as Error).message` with `errorMessage(error)`; change the "New source" row into a header with title + button:

```tsx
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">Your sources</h2>
            <p className="text-xs text-muted">Connectors that ingest and index documents for retrieval.</p>
          </div>
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> New source
          </Button>
        </div>
```
Wrap the existing states (`isLoading`/`isError`/empty/grid) inside `<div className="mx-auto max-w-5xl">…</div>`. Keep the grid, skeletons, and dialog exactly as they are aside from `errorMessage(error)`.

- [ ] **Step 2: Restyle `components/sources/SourceCard.tsx`**

Read the current file; keep its structure and links. Refine: card hover lifts via `hover:shadow-soft`, add a small source-type icon row, tighten typography. Concretely ensure the card root uses `className="group transition hover:shadow-soft"` on the `Card`, and the title uses `text-sm font-semibold tracking-tight group-hover:text-accent`. Keep the `Badge`s and the `/sources/[id]` link.

- [ ] **Step 3: Run + commit**

Run: `npm test && npm run typecheck && npm run build`
Expected: all green.
```bash
git add app/sources/page.tsx components/sources/SourceCard.tsx lib/errors.ts
git commit -m "feat: restyle sources list and add errorMessage helper"
```

---

### Task 9: Restyle Source detail + fix documents refresh on sync completion

**Files:**
- Modify: `app/sources/[id]/page.tsx`, `components/sources/SyncPanel.tsx`

**Interfaces:**
- Consumes: `useQueryClient`, `qk`, `isTerminalStatus` is not needed (use explicit success check), existing sync hooks.

- [ ] **Step 1: Fix `components/sources/SyncPanel.tsx` to refresh documents when a sync finishes**

Add `useEffect` + `useQueryClient` + `qk`, and invalidate the documents query when the polled job reaches a successful terminal status (currently only invalidated on trigger). Add imports:
```tsx
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "@/lib/query-keys";
```
Inside the component, after `const { data: job } = useSyncJob(jobId);`:
```tsx
  const qc = useQueryClient();
  useEffect(() => {
    if (job && (job.status === "success" || job.status === "partial_success")) {
      qc.invalidateQueries({ queryKey: qk.documents(sourceId) });
    }
  }, [job?.status, sourceId, qc]);
```
Keep the rest of `SyncPanel` as-is.

- [ ] **Step 2: Restyle `app/sources/[id]/page.tsx`**

Read the current file. Keep all data hooks and states. Apply: import `errorMessage` from `@/lib/errors` and replace `(error as Error).message`; wrap content in `mx-auto max-w-4xl`; give the Configuration/Sync/Documents sections consistent `text-sm font-semibold` headers and `space-y-6` rhythm (already present). Keep `SyncPanel`, `DocumentList`, the config `<pre>`.

- [ ] **Step 3: Run + commit**

Run: `npm test && npm run typecheck && npm run build`
Expected: all green.
```bash
git add app/sources/[id]/page.tsx components/sources/SyncPanel.tsx
git commit -m "feat: restyle source detail and refresh documents on sync completion"
```

---

### Task 10: Restyle Document detail

**Files:**
- Modify: `app/documents/[id]/page.tsx`, `components/documents/DocumentList.tsx`, `components/documents/ChunkCard.tsx`

**Interfaces:** unchanged.

- [ ] **Step 1: Restyle the document detail page**

In `app/documents/[id]/page.tsx`: import `errorMessage` from `@/lib/errors`, replace `(error as Error).message`; add a small section header above the chunks ("Chunks · N" when loaded) and keep the `mx-auto max-w-3xl` column, skeletons, and empty/error states.

- [ ] **Step 2: Restyle `DocumentList.tsx` and `ChunkCard.tsx`**

Read both. Keep structure/links. Refine: `DocumentList` rows use `hover:shadow-soft` on the Card and `text-sm font-medium` titles with `text-xs text-muted` URIs; `ChunkCard` keeps the `#index` Badge + monospace text, with `leading-relaxed` and consistent spacing. No behavior change.

- [ ] **Step 3: Run + commit**

Run: `npm test && npm run typecheck && npm run build`
Expected: all green.
```bash
git add app/documents/[id]/page.tsx components/documents/
git commit -m "feat: restyle document detail and chunk list"
```

---

### Task 11: README + final verification gate

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Update `README.md`**

Add a short "## Conversations" section: conversations are listed in the chat rail (`GET /chat/conversations`), open one to continue it (`?c=<id>`), "New chat" starts a fresh one. Note known limitations: no rename/delete/search; chat is not streamed. Keep the existing setup/how-it-works content.

- [ ] **Step 2: Full gate — all must pass**

Run: `npm test`
Expected: entire suite green (report the count).

Run: `npm run typecheck && npm run lint && npm run build`
Expected: all succeed; build lists routes `/`, `/sources`, `/sources/[id]`, `/documents/[id]`, `/api/backend/[...path]`.

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: document conversations in the console README"
```

---

## Self-Review

**Spec coverage:**
- Backend conversation endpoints + types → Task 2.
- `page_number` removal → Task 2 (+ fixture fix).
- Thread mapper recovering citations/grounded → Task 2.
- `useChat` rework: load/hydration/generation-guard/send side-effects (+ reset-race fix) → Task 3.
- `?c=` routing + `<Suspense>` → Task 7.
- Three-pane: icon rail → Task 4; conversation rail → Task 6; thread/composer → Task 7.
- Sources popover by composer → Tasks 5 + 7.
- Refined soft-modern tokens + Inter → Task 1 (inherited by primitives).
- Full overhaul of sources/source-detail/document-detail → Tasks 8/9/10.
- Folded fixes: reset race → Task 3; sync→documents refresh → Task 9; (opportunistic) shared `errorMessage` helper → Tasks 8–10.
- Testing targets (mapper, guard, conversations hooks, rail, time) → Tasks 2/3/6.
- Final gate → Task 11.

**Placeholder scan:** No TBD/TODO; every code step has complete code or a precise, self-contained edit. Restyle tasks that say "read the current file" name the exact classes/props to change (visual-only, behavior preserved).

**Type consistency:** `ChatMessage`/`ChatState`/`ChatAction` consistent across Tasks 2/3/7. `ConversationSummary`/`ConversationDetail`/`ConversationMessage` consistent across Tasks 2/3/6/7. `api.listConversations`/`getConversation`, `qk.conversations`/`conversation(id)` consistent. `useChat(routeConversationId, detail?)` signature consistent between Task 3 and its caller in Task 7. `ChatComposer` props extended in Task 7 match its single caller. `errorMessage` defined once (Task 8) and reused (Tasks 9/10).

**Deviation note:** The shared `errorMessage` helper, originally a deferred minor, is introduced here because pages are being restyled anyway. Other deferred minors (`TERMINAL_SYNC_STATUSES` readonly, `CreateSourceDialog` reset-on-open) remain out of scope — not touched by this work.
