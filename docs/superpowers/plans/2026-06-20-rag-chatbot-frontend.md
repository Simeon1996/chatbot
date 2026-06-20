# RAG ChatBot Console Frontend — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a polished Next.js "full console" for the existing FastAPI RAG backend — chat with citations, source management, sync jobs, and document/chunk browsing.

**Architecture:** Next.js 15 App Router app. The browser only talks to Next; a catch-all Route Handler proxies to FastAPI server-side, injecting identity headers (no CORS needed). Server state via TanStack Query; chat thread is client-side (backend has no history endpoint). Styling via Tailwind CSS v4 with a small set of hand-rolled UI primitives.

**Tech Stack:** Next.js 15, React 19, TypeScript (strict), Tailwind CSS v4, @tanstack/react-query v5, lucide-react, Vitest + Testing Library.

## Global Constraints

- Node >= 20, npm. Next.js `^15`, React `^19`, TypeScript `^5`, Tailwind CSS `^4`, @tanstack/react-query `^5`, lucide-react `^0.4x`, Vitest `^2`.
- TypeScript `strict: true`. ESLint and Prettier must pass.
- The browser MUST NOT call the FastAPI backend directly. All backend traffic goes through `/api/backend/<path>` (the Next proxy). Only `app/api/backend/[...path]/route.ts` and `lib/proxy.ts` may read `BACKEND_URL`.
- Identity headers: `X-Tenant-Id` (default `tenant_default`), `X-User-Id` (default `user_default`), read from cookies `cb_tenant_id` / `cb_user_id`.
- Feature components never call `fetch` directly — they go through hooks → `lib/api.ts`.
- Light theme only. Accent color used sparingly. Design tokens come from `app/globals.css` `@theme`.
- Backend base URL default `http://127.0.0.1:8000`, overridable via `BACKEND_URL` env.
- Enums (copy verbatim):
  - `SourceType`: `url`, `database`, `local_path`, `remote_path`, `s3`, `google_drive`, `notion`
  - `SyncMode`: `manual`, `every_15_minutes`, `hourly`, `daily`, `weekly`, `monthly`
  - `SyncJobStatus`: `pending`, `running`, `success`, `partial_success`, `failed`, `cancelled`
  - Terminal sync statuses: `success`, `partial_success`, `failed`, `cancelled`

---

## File Structure

```
chatbot/
├── package.json, tsconfig.json, next.config.ts, postcss.config.mjs,
│   eslint.config.mjs, .prettierrc, vitest.config.ts, vitest.setup.ts,
│   .gitignore, .env.example
├── app/
│   ├── globals.css                     # Tailwind v4 import + @theme tokens
│   ├── layout.tsx                      # root layout: providers + sidebar shell
│   ├── providers.tsx                   # QueryClientProvider + ToastProvider
│   ├── page.tsx                        # Chat (home)
│   ├── sources/page.tsx                # Sources list + create
│   ├── sources/[id]/page.tsx           # Source detail: config, sync, documents
│   ├── documents/[id]/page.tsx         # Document detail: chunks
│   └── api/backend/[...path]/route.ts  # proxy to FastAPI
├── lib/
│   ├── cn.ts                           # className joiner
│   ├── types.ts                        # TS mirrors of backend schemas/enums
│   ├── identity.ts                     # cookie helpers + defaults
│   ├── proxy.ts                        # pure proxy helpers (testable)
│   ├── api.ts                          # typed endpoint client (browser → /api/backend)
│   └── query-keys.ts                   # TanStack query keys
├── hooks/
│   ├── useHealth.ts, useIdentity.ts, useSources.ts, useSource.ts,
│   ├── useDocuments.ts, useChunks.ts, useSyncSource.ts, useSyncJob.ts,
│   ├── useLastSyncJob.ts, useChat.ts (+ chatReducer)
├── components/
│   ├── ui/                 # Button, Card, Input, Textarea, Select, Badge,
│   │                       # Dialog, Spinner, Skeleton, Toast, EmptyState
│   ├── layout/             # Sidebar, TopBar, HealthDot, SettingsPopover
│   ├── chat/               # SourcePicker, MessageBubble, CitationChip, ChatComposer, ChatThread
│   ├── sources/            # SourceCard, CreateSourceDialog, SyncPanel
│   └── documents/          # DocumentList, ChunkCard
└── test/utils.tsx          # renderWithClient helper
```

---

### Task 1: Project scaffold & tooling

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `.prettierrc`, `vitest.config.ts`, `vitest.setup.ts`, `.gitignore`, `.env.example`
- Create: `app/globals.css`, `app/layout.tsx`, `app/page.tsx` (temporary placeholders)
- Create: `lib/cn.ts`
- Test: `lib/cn.test.ts`

**Interfaces:**
- Produces: `cn(...inputs: Array<string | false | null | undefined>): string` from `lib/cn.ts`.
- Produces: working `npm run dev`, `npm run build`, `npm run lint`, `npm test`, `npm run typecheck`.

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "rag-chatbot-console",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "next": "^15.1.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "@tanstack/react-query": "^5.62.0",
    "lucide-react": "^0.468.0"
  },
  "devDependencies": {
    "typescript": "^5.7.0",
    "@types/node": "^22.10.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "tailwindcss": "^4.0.0",
    "@tailwindcss/postcss": "^4.0.0",
    "postcss": "^8.4.49",
    "eslint": "^9.17.0",
    "eslint-config-next": "^15.1.0",
    "prettier": "^3.4.0",
    "vitest": "^2.1.0",
    "@vitejs/plugin-react": "^4.3.0",
    "jsdom": "^25.0.0",
    "@testing-library/react": "^16.1.0",
    "@testing-library/dom": "^10.4.0",
    "@testing-library/jest-dom": "^6.6.0",
    "@testing-library/user-event": "^14.5.0"
  }
}
```

- [ ] **Step 2: Install dependencies**

Run: `npm install`
Expected: completes, creates `node_modules` and `package-lock.json`.

- [ ] **Step 3: Create config files**

`tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "ES2022"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

`next.config.ts`:
```ts
import type { NextConfig } from "next";
const nextConfig: NextConfig = {};
export default nextConfig;
```

`postcss.config.mjs`:
```js
const config = { plugins: { "@tailwindcss/postcss": {} } };
export default config;
```

`eslint.config.mjs`:
```js
import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const compat = new FlatCompat({ baseDirectory: __dirname });

export default [...compat.extends("next/core-web-vitals", "next/typescript")];
```

`.prettierrc`:
```json
{ "semi": true, "singleQuote": false, "trailingComma": "all", "printWidth": 100 }
```

`.gitignore`:
```
node_modules/
.next/
out/
.env.local
*.tsbuildinfo
next-env.d.ts
coverage/
```

`.env.example`:
```
# URL of the FastAPI RAG backend. The Next proxy forwards here server-side.
BACKEND_URL=http://127.0.0.1:8000
```

- [ ] **Step 4: Create Vitest config and setup**

`vitest.config.ts`:
```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "url";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
  },
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
});
```

`vitest.setup.ts`:
```ts
import "@testing-library/jest-dom/vitest";
```

- [ ] **Step 5: Create Tailwind v4 globals with design tokens**

`app/globals.css`:
```css
@import "tailwindcss";

@theme {
  --color-canvas: #f6f6f4;
  --color-card: #ffffff;
  --color-ink: #1c1917;
  --color-muted: #6f6a66;
  --color-line: #e8e6e2;
  --color-accent: #5b5bd6;
  --color-accent-fg: #ffffff;
  --color-accent-soft: #ecedfb;
  --color-good: #15803d;
  --color-good-soft: #e7f6ec;
  --color-warn: #b45309;
  --color-warn-soft: #fdf1e3;
  --color-bad: #b91c1c;
  --color-bad-soft: #fbeaea;

  --radius-card: 16px;
  --radius-control: 10px;

  --shadow-soft: 0 1px 2px rgba(28, 25, 23, 0.04), 0 10px 30px -16px rgba(28, 25, 23, 0.18);
  --shadow-pop: 0 8px 40px -12px rgba(28, 25, 23, 0.25);

  --font-sans: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  --font-mono: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace;
}

html, body {
  background-color: var(--color-canvas);
  color: var(--color-ink);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
}
```

- [ ] **Step 6: Create temporary root layout and page**

`app/layout.tsx`:
```tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RAG Console",
  description: "Console for the Extensible RAG ChatBot",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

`app/page.tsx`:
```tsx
export default function Page() {
  return <main className="p-8">Scaffold OK</main>;
}
```

- [ ] **Step 7: Write the failing test for `cn`**

`lib/cn.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { cn } from "./cn";

describe("cn", () => {
  it("joins truthy class names with spaces", () => {
    expect(cn("a", "b", "c")).toBe("a b c");
  });
  it("drops falsey values", () => {
    expect(cn("a", false, null, undefined, "b")).toBe("a b");
  });
  it("returns empty string with no truthy input", () => {
    expect(cn(false, null, undefined)).toBe("");
  });
});
```

- [ ] **Step 8: Run the test to verify it fails**

Run: `npm test -- lib/cn.test.ts`
Expected: FAIL — cannot resolve `./cn`.

- [ ] **Step 9: Implement `lib/cn.ts`**

```ts
export function cn(...inputs: Array<string | false | null | undefined>): string {
  return inputs.filter(Boolean).join(" ");
}
```

- [ ] **Step 10: Run the test to verify it passes**

Run: `npm test -- lib/cn.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 11: Verify build, lint, typecheck**

Run: `npm run typecheck && npm run lint && npm run build`
Expected: all succeed; build outputs the `/` route.

- [ ] **Step 12: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js app with Tailwind v4, Vitest, and cn util"
```

---

### Task 2: Domain types, identity helpers, query keys

**Files:**
- Create: `lib/types.ts`, `lib/identity.ts`, `lib/query-keys.ts`
- Test: `lib/identity.test.ts`

**Interfaces:**
- Produces (`lib/types.ts`): `SourceType`, `SyncMode`, `SyncJobStatus`, `SyncPolicy`, `Source`, `SyncJob`, `ManualSyncResult`, `DocumentRecord`, `ChunkRecord`, `Citation`, `ChatResult`, `Health`, `CreateSourceInput`, `ChatInput`, `TERMINAL_SYNC_STATUSES`, `isTerminalStatus`.
- Produces (`lib/identity.ts`): `Identity { tenantId, userId }`, `TENANT_COOKIE`, `USER_COOKIE`, `DEFAULT_TENANT`, `DEFAULT_USER`, `parseIdentityCookies(cookieHeader: string): Identity`.
- Produces (`lib/query-keys.ts`): `qk` object.

- [ ] **Step 1: Create `lib/types.ts`**

```ts
export type SourceType =
  | "url" | "database" | "local_path" | "remote_path" | "s3" | "google_drive" | "notion";

export type SyncMode =
  | "manual" | "every_15_minutes" | "hourly" | "daily" | "weekly" | "monthly";

export type SyncJobStatus =
  | "pending" | "running" | "success" | "partial_success" | "failed" | "cancelled";

export const TERMINAL_SYNC_STATUSES: SyncJobStatus[] = [
  "success", "partial_success", "failed", "cancelled",
];

export function isTerminalStatus(status: SyncJobStatus | undefined): boolean {
  return status !== undefined && TERMINAL_SYNC_STATUSES.includes(status);
}

export interface SyncPolicy {
  id: string;
  tenant_id: string;
  mode: SyncMode;
  cron_expression: string | null;
  timezone: string;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface Source {
  id: string;
  tenant_id: string;
  name: string;
  source_type: SourceType;
  config: Record<string, unknown>;
  sync_policy_id: string | null;
  enabled: boolean;
  created_at: string;
  updated_at: string;
  sync_policy: SyncPolicy | null;
}

export interface SyncJob {
  id: string;
  tenant_id: string;
  source_id: string;
  status: SyncJobStatus;
  started_at: string | null;
  finished_at: string | null;
  error_message: string | null;
  stats: Record<string, unknown>;
  errors: Array<Record<string, unknown>>;
}

export interface ManualSyncResult {
  sync_job_id: string;
  status: SyncJobStatus;
  stats: Record<string, unknown>;
  errors: Array<Record<string, unknown>>;
}

export interface DocumentRecord {
  id: string;
  tenant_id: string;
  source_id: string;
  external_id: string;
  uri: string;
  title: string | null;
  mime_type: string | null;
  content_hash: string;
  metadata: Record<string, unknown>;
  last_seen_at: string;
  deleted_at: string | null;
}

export interface ChunkRecord {
  id: string;
  tenant_id: string;
  source_id: string;
  document_id: string;
  chunk_index: number;
  text: string;
  metadata: Record<string, unknown>;
}

export interface Citation {
  document_id: string | null;
  source_id: string | null;
  uri: string | null;
  title: string | null;
  page_number: number | null;
}

export interface ChatResult {
  conversation_id: string;
  answer: string;
  citations: Citation[];
  grounded: boolean;
}

export interface Health {
  status: string;
  registered_source_types: string[];
}

export interface CreateSourceInput {
  name: string;
  source_type: SourceType;
  config: Record<string, unknown>;
  sync_policy?: { mode: SyncMode; enabled: boolean; timezone?: string | null };
}

export interface ChatInput {
  message: string;
  conversation_id?: string | null;
  selected_source_ids: string[];
}
```

- [ ] **Step 2: Create `lib/query-keys.ts`**

```ts
export const qk = {
  health: ["health"] as const,
  sources: ["sources"] as const,
  source: (id: string) => ["sources", id] as const,
  documents: (sourceId: string) => ["sources", sourceId, "documents"] as const,
  chunks: (documentId: string) => ["documents", documentId, "chunks"] as const,
  syncJob: (id: string) => ["sync-jobs", id] as const,
};
```

- [ ] **Step 3: Write the failing test for identity parsing**

`lib/identity.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { parseIdentityCookies, DEFAULT_TENANT, DEFAULT_USER } from "./identity";

describe("parseIdentityCookies", () => {
  it("reads tenant and user from the cookie header", () => {
    const id = parseIdentityCookies("cb_tenant_id=acme; cb_user_id=alice");
    expect(id).toEqual({ tenantId: "acme", userId: "alice" });
  });
  it("falls back to defaults when cookies are missing", () => {
    const id = parseIdentityCookies("other=1");
    expect(id).toEqual({ tenantId: DEFAULT_TENANT, userId: DEFAULT_USER });
  });
  it("handles an empty header", () => {
    expect(parseIdentityCookies("")).toEqual({
      tenantId: DEFAULT_TENANT,
      userId: DEFAULT_USER,
    });
  });
  it("decodes URI-encoded values", () => {
    const id = parseIdentityCookies("cb_tenant_id=team%20one");
    expect(id.tenantId).toBe("team one");
  });
});
```

- [ ] **Step 4: Run the test to verify it fails**

Run: `npm test -- lib/identity.test.ts`
Expected: FAIL — cannot resolve `./identity`.

- [ ] **Step 5: Implement `lib/identity.ts`**

```ts
export const TENANT_COOKIE = "cb_tenant_id";
export const USER_COOKIE = "cb_user_id";
export const DEFAULT_TENANT = "tenant_default";
export const DEFAULT_USER = "user_default";

export interface Identity {
  tenantId: string;
  userId: string;
}

function readCookie(cookieHeader: string, name: string): string | null {
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === name) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

export function parseIdentityCookies(cookieHeader: string): Identity {
  return {
    tenantId: readCookie(cookieHeader, TENANT_COOKIE) || DEFAULT_TENANT,
    userId: readCookie(cookieHeader, USER_COOKIE) || DEFAULT_USER,
  };
}
```

- [ ] **Step 6: Run the test to verify it passes**

Run: `npm test -- lib/identity.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 7: Typecheck and commit**

Run: `npm run typecheck`
Expected: success.

```bash
git add -A
git commit -m "feat: add domain types, identity cookie helpers, and query keys"
```

---

### Task 3: Backend proxy (pure helpers + Route Handler)

**Files:**
- Create: `lib/proxy.ts`, `app/api/backend/[...path]/route.ts`
- Test: `lib/proxy.test.ts`

**Interfaces:**
- Consumes: `Identity`, `TENANT_COOKIE`, `USER_COOKIE`, `DEFAULT_TENANT`, `DEFAULT_USER` from `lib/identity.ts`.
- Produces (`lib/proxy.ts`):
  - `buildUpstreamUrl(backendUrl: string, path: string[], search: string): string`
  - `buildUpstreamHeaders(identity: Identity): Record<string, string>`
  - `normalizeUpstream(upstream: Response): Promise<{ status: number; body: unknown }>` — on non-2xx returns `{ status, body: { error: string } }`.
- Produces: route handlers `GET` and `POST` at `/api/backend/<path>`.

- [ ] **Step 1: Write the failing test for proxy helpers**

`lib/proxy.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { buildUpstreamUrl, buildUpstreamHeaders, normalizeUpstream } from "./proxy";

describe("buildUpstreamUrl", () => {
  it("joins path segments and preserves search", () => {
    expect(buildUpstreamUrl("http://h:8000", ["sources", "abc"], "?q=1")).toBe(
      "http://h:8000/sources/abc?q=1",
    );
  });
  it("works with empty search", () => {
    expect(buildUpstreamUrl("http://h:8000", ["health"], "")).toBe("http://h:8000/health");
  });
});

describe("buildUpstreamHeaders", () => {
  it("sets content-type and identity headers", () => {
    expect(buildUpstreamHeaders({ tenantId: "acme", userId: "alice" })).toEqual({
      "Content-Type": "application/json",
      "X-Tenant-Id": "acme",
      "X-User-Id": "alice",
    });
  });
});

describe("normalizeUpstream", () => {
  it("passes through JSON on success", async () => {
    const res = new Response(JSON.stringify({ ok: true }), { status: 200 });
    expect(await normalizeUpstream(res)).toEqual({ status: 200, body: { ok: true } });
  });
  it("maps FastAPI detail to a normalized error on failure", async () => {
    const res = new Response(JSON.stringify({ detail: "Source not found" }), { status: 404 });
    expect(await normalizeUpstream(res)).toEqual({
      status: 404,
      body: { error: "Source not found" },
    });
  });
  it("handles empty bodies", async () => {
    const res = new Response("", { status: 200 });
    expect(await normalizeUpstream(res)).toEqual({ status: 200, body: null });
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- lib/proxy.test.ts`
Expected: FAIL — cannot resolve `./proxy`.

- [ ] **Step 3: Implement `lib/proxy.ts`**

```ts
import type { Identity } from "./identity";

export function buildUpstreamUrl(backendUrl: string, path: string[], search: string): string {
  const base = backendUrl.replace(/\/$/, "");
  return `${base}/${path.join("/")}${search}`;
}

export function buildUpstreamHeaders(identity: Identity): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "X-Tenant-Id": identity.tenantId,
    "X-User-Id": identity.userId,
  };
}

export async function normalizeUpstream(
  upstream: Response,
): Promise<{ status: number; body: unknown }> {
  const text = await upstream.text();
  const data = text ? JSON.parse(text) : null;
  if (upstream.ok) {
    return { status: upstream.status, body: data };
  }
  let detail: unknown = upstream.statusText;
  if (data && typeof data === "object" && "detail" in data) {
    detail = (data as { detail: unknown }).detail;
  }
  const error = typeof detail === "string" ? detail : JSON.stringify(detail);
  return { status: upstream.status, body: { error } };
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- lib/proxy.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 5: Implement the Route Handler**

`app/api/backend/[...path]/route.ts`:
```ts
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_TENANT, DEFAULT_USER, TENANT_COOKIE, USER_COOKIE } from "@/lib/identity";
import { buildUpstreamHeaders, buildUpstreamUrl, normalizeUpstream } from "@/lib/proxy";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

async function forward(req: NextRequest, path: string[]): Promise<NextResponse> {
  const store = await cookies();
  const identity = {
    tenantId: store.get(TENANT_COOKIE)?.value || DEFAULT_TENANT,
    userId: store.get(USER_COOKIE)?.value || DEFAULT_USER,
  };
  const url = buildUpstreamUrl(BACKEND_URL, path, req.nextUrl.search);
  const init: RequestInit = { method: req.method, headers: buildUpstreamHeaders(identity) };
  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.text();
  }
  let upstream: Response;
  try {
    upstream = await fetch(url, init);
  } catch {
    return NextResponse.json({ error: "Backend unreachable" }, { status: 502 });
  }
  const { status, body } = await normalizeUpstream(upstream);
  return NextResponse.json(body, { status });
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return forward(req, (await ctx.params).path);
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return forward(req, (await ctx.params).path);
}
```

- [ ] **Step 6: Typecheck, build, commit**

Run: `npm run typecheck && npm run build`
Expected: success; build lists the `/api/backend/[...path]` route.

```bash
git add -A
git commit -m "feat: add server-side proxy to FastAPI backend"
```

---

### Task 4: Typed API client

**Files:**
- Create: `lib/api.ts`
- Test: `lib/api.test.ts`

**Interfaces:**
- Consumes: types from `lib/types.ts`.
- Produces (`lib/api.ts`): an `api` object with:
  - `health(): Promise<Health>`
  - `listSources(): Promise<Source[]>`
  - `getSource(id: string): Promise<Source>`
  - `createSource(input: CreateSourceInput): Promise<Source>`
  - `syncSource(id: string): Promise<ManualSyncResult>`
  - `getSyncJob(id: string): Promise<SyncJob>`
  - `listDocuments(sourceId: string): Promise<DocumentRecord[]>`
  - `listChunks(documentId: string): Promise<ChunkRecord[]>`
  - `chat(input: ChatInput): Promise<ChatResult>`
  - On non-ok responses it throws `Error` with the `error` message from the proxy.

- [ ] **Step 1: Write the failing test**

`lib/api.test.ts`:
```ts
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { api } from "./api";

function mockFetch(body: unknown, ok = true, status = 200) {
  return vi.fn().mockResolvedValue({
    ok,
    status,
    text: async () => JSON.stringify(body),
  } as Response);
}

describe("api client", () => {
  beforeEach(() => vi.restoreAllMocks());
  afterEach(() => vi.restoreAllMocks());

  it("GETs sources from the proxy", async () => {
    const fetchMock = mockFetch([{ id: "s1" }]);
    vi.stubGlobal("fetch", fetchMock);
    const result = await api.listSources();
    expect(fetchMock).toHaveBeenCalledWith("/api/backend/sources", expect.objectContaining({}));
    expect(result).toEqual([{ id: "s1" }]);
  });

  it("POSTs chat with a JSON body", async () => {
    const fetchMock = mockFetch({ conversation_id: "c1", answer: "hi", citations: [], grounded: true });
    vi.stubGlobal("fetch", fetchMock);
    await api.chat({ message: "yo", selected_source_ids: ["s1"] });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/backend/chat");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ message: "yo", selected_source_ids: ["s1"] });
  });

  it("throws the normalized error message on failure", async () => {
    const fetchMock = mockFetch({ error: "Source not found" }, false, 404);
    vi.stubGlobal("fetch", fetchMock);
    await expect(api.getSource("nope")).rejects.toThrow("Source not found");
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- lib/api.test.ts`
Expected: FAIL — cannot resolve `./api`.

- [ ] **Step 3: Implement `lib/api.ts`**

```ts
import type {
  ChatInput, ChatResult, ChunkRecord, CreateSourceInput, DocumentRecord,
  Health, ManualSyncResult, Source, SyncJob,
} from "./types";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/backend/${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export const api = {
  health: () => request<Health>("health"),
  listSources: () => request<Source[]>("sources"),
  getSource: (id: string) => request<Source>(`sources/${id}`),
  createSource: (input: CreateSourceInput) =>
    request<Source>("sources", { method: "POST", body: JSON.stringify(input) }),
  syncSource: (id: string) =>
    request<ManualSyncResult>(`sources/${id}/sync`, { method: "POST" }),
  getSyncJob: (id: string) => request<SyncJob>(`sync-jobs/${id}`),
  listDocuments: (sourceId: string) =>
    request<DocumentRecord[]>(`sources/${sourceId}/documents`),
  listChunks: (documentId: string) =>
    request<ChunkRecord[]>(`documents/${documentId}/chunks`),
  chat: (input: ChatInput) =>
    request<ChatResult>("chat", { method: "POST", body: JSON.stringify(input) }),
};
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- lib/api.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add typed API client over the proxy"
```

---

### Task 5: UI primitives

**Files:**
- Create: `components/ui/Button.tsx`, `components/ui/Card.tsx`, `components/ui/Input.tsx`, `components/ui/Textarea.tsx`, `components/ui/Select.tsx`, `components/ui/Badge.tsx`, `components/ui/Spinner.tsx`, `components/ui/Skeleton.tsx`, `components/ui/Dialog.tsx`, `components/ui/EmptyState.tsx`
- Test: `components/ui/Button.test.tsx`, `components/ui/Badge.test.tsx`, `components/ui/Dialog.test.tsx`

**Interfaces:**
- Consumes: `cn` from `lib/cn.ts`.
- Produces:
  - `Button({ variant?: "primary" | "ghost" | "outline"; loading?: boolean } & button props)`
  - `Card`, `CardHeader`, `CardBody` (div wrappers with classes)
  - `Input` (input props), `Textarea` (textarea props), `Select({ options: {value,label}[] } & select props)`
  - `Badge({ tone?: "neutral" | "accent" | "good" | "warn" | "bad" })`
  - `Spinner({ className? })`, `Skeleton({ className? })`
  - `Dialog({ open: boolean; onClose: () => void; title: string; children })`
  - `EmptyState({ icon?: ReactNode; title: string; description?: string; action?: ReactNode })`

- [ ] **Step 1: Write failing tests**

`components/ui/Button.test.tsx`:
```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "./Button";

describe("Button", () => {
  it("renders its children and fires onClick", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
  it("is disabled and shows a spinner when loading", () => {
    render(<Button loading>Save</Button>);
    expect(screen.getByRole("button")).toBeDisabled();
  });
});
```

`components/ui/Badge.test.tsx`:
```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Badge } from "./Badge";

describe("Badge", () => {
  it("renders the label", () => {
    render(<Badge tone="good">grounded</Badge>);
    expect(screen.getByText("grounded")).toBeInTheDocument();
  });
});
```

`components/ui/Dialog.test.tsx`:
```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Dialog } from "./Dialog";

describe("Dialog", () => {
  it("does not render content when closed", () => {
    render(<Dialog open={false} onClose={() => {}} title="T">body</Dialog>);
    expect(screen.queryByText("body")).not.toBeInTheDocument();
  });
  it("renders title/content when open and closes on the close button", async () => {
    const onClose = vi.fn();
    render(<Dialog open onClose={onClose} title="My Dialog">body</Dialog>);
    expect(screen.getByText("My Dialog")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- components/ui`
Expected: FAIL — modules not found.

- [ ] **Step 3: Implement the primitives**

`components/ui/Button.tsx`:
```tsx
"use client";
import { cn } from "@/lib/cn";
import { Loader2 } from "lucide-react";

type Variant = "primary" | "ghost" | "outline";

const styles: Record<Variant, string> = {
  primary: "bg-accent text-accent-fg hover:opacity-90",
  outline: "border border-line bg-card text-ink hover:bg-canvas",
  ghost: "text-ink hover:bg-canvas",
};

export function Button({
  variant = "primary",
  loading = false,
  className,
  children,
  disabled,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-control px-4 py-2 text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed",
        styles[variant],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
```

`components/ui/Card.tsx`:
```tsx
import { cn } from "@/lib/cn";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-card border border-line bg-card shadow-soft", className)}
      {...props}
    />
  );
}
export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("border-b border-line px-5 py-4", className)} {...props} />;
}
export function CardBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-5 py-4", className)} {...props} />;
}
```

`components/ui/Input.tsx`:
```tsx
import { cn } from "@/lib/cn";
export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full rounded-control border border-line bg-card px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-accent",
        className,
      )}
      {...props}
    />
  );
}
```

`components/ui/Textarea.tsx`:
```tsx
import { cn } from "@/lib/cn";
export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full rounded-control border border-line bg-card px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-accent",
        className,
      )}
      {...props}
    />
  );
}
```

`components/ui/Select.tsx`:
```tsx
import { cn } from "@/lib/cn";
export function Select({
  options, className, ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[] }) {
  return (
    <select
      className={cn(
        "w-full rounded-control border border-line bg-card px-3 py-2 text-sm outline-none focus:border-accent",
        className,
      )}
      {...props}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}
```

`components/ui/Badge.tsx`:
```tsx
import { cn } from "@/lib/cn";
type Tone = "neutral" | "accent" | "good" | "warn" | "bad";
const tones: Record<Tone, string> = {
  neutral: "bg-canvas text-muted",
  accent: "bg-accent-soft text-accent",
  good: "bg-good-soft text-good",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
};
export function Badge({
  tone = "neutral", className, ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
```

`components/ui/Spinner.tsx`:
```tsx
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-4 w-4 animate-spin text-muted", className)} aria-label="loading" />;
}
```

`components/ui/Skeleton.tsx`:
```tsx
import { cn } from "@/lib/cn";
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-control bg-line/70", className)} />;
}
```

`components/ui/Dialog.tsx`:
```tsx
"use client";
import { X } from "lucide-react";

export function Dialog({
  open, onClose, title, children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/30" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative z-10 w-full max-w-lg rounded-card bg-card shadow-pop"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-base font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-control p-1 hover:bg-canvas">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
```

`components/ui/EmptyState.tsx`:
```tsx
export function EmptyState({
  icon, title, description, action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-line bg-card/50 px-6 py-16 text-center">
      {icon && <div className="mb-3 text-muted">{icon}</div>}
      <p className="text-sm font-medium text-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- components/ui`
Expected: PASS (Button 2, Badge 1, Dialog 2).

- [ ] **Step 5: Typecheck and commit**

Run: `npm run typecheck`
Expected: success.

```bash
git add -A
git commit -m "feat: add UI primitive components"
```

---

### Task 6: App shell — providers, layout, sidebar, settings, health

**Files:**
- Create: `app/providers.tsx`, `hooks/useHealth.ts`, `hooks/useIdentity.ts`, `components/layout/Sidebar.tsx`, `components/layout/TopBar.tsx`, `components/layout/HealthDot.tsx`, `components/layout/SettingsPopover.tsx`, `test/utils.tsx`
- Modify: `app/layout.tsx` (wire providers + shell)
- Test: `hooks/useIdentity.test.tsx`, `components/layout/HealthDot.test.tsx`

**Interfaces:**
- Consumes: `api` (`lib/api.ts`), `qk` (`lib/query-keys.ts`), identity constants (`lib/identity.ts`), UI primitives.
- Produces:
  - `Providers({ children })` — wraps `QueryClientProvider`.
  - `useHealth(): UseQueryResult<Health>` — polls every 30s, `retry: false`.
  - `useIdentity(): { identity: Identity; setIdentity: (i: Identity) => void }` — reads `document.cookie`, writes cookies, invalidates all queries on change.
  - `renderWithClient(ui)` test helper from `test/utils.tsx`.

- [ ] **Step 1: Create the test helper `test/utils.tsx`**

```tsx
import { ReactElement } from "react";
import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

export function renderWithClient(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}
```

- [ ] **Step 2: Write failing tests**

`hooks/useIdentity.test.tsx`:
```tsx
import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useIdentity } from "./useIdentity";

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient();
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("useIdentity", () => {
  beforeEach(() => {
    document.cookie = "cb_tenant_id=; max-age=0";
    document.cookie = "cb_user_id=; max-age=0";
  });
  it("defaults to tenant_default / user_default", () => {
    const { result } = renderHook(() => useIdentity(), { wrapper });
    expect(result.current.identity).toEqual({
      tenantId: "tenant_default",
      userId: "user_default",
    });
  });
  it("persists a new identity to cookies", () => {
    const { result } = renderHook(() => useIdentity(), { wrapper });
    act(() => result.current.setIdentity({ tenantId: "acme", userId: "alice" }));
    expect(document.cookie).toContain("cb_tenant_id=acme");
    expect(result.current.identity.tenantId).toBe("acme");
  });
});
```

`components/layout/HealthDot.test.tsx`:
```tsx
import { describe, it, expect, vi, afterEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { renderWithClient } from "@/test/utils";
import { HealthDot } from "./HealthDot";

afterEach(() => vi.restoreAllMocks());

describe("HealthDot", () => {
  it("shows connected when health resolves", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ status: "ok", registered_source_types: [] }),
      }),
    );
    renderWithClient(<HealthDot />);
    await waitFor(() => expect(screen.getByText(/connected/i)).toBeInTheDocument());
  });
  it("shows offline when health fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    renderWithClient(<HealthDot />);
    await waitFor(() => expect(screen.getByText(/offline/i)).toBeInTheDocument());
  });
});
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `npm test -- hooks/useIdentity.test.tsx components/layout/HealthDot.test.tsx`
Expected: FAIL — modules not found.

- [ ] **Step 4: Implement providers and hooks**

`app/providers.tsx`:
```tsx
"use client";
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 10_000, refetchOnWindowFocus: false } },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
```

`hooks/useHealth.ts`:
```ts
"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";

export function useHealth() {
  return useQuery({
    queryKey: qk.health,
    queryFn: api.health,
    refetchInterval: 30_000,
    retry: false,
  });
}
```

`hooks/useIdentity.ts`:
```ts
"use client";
import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  DEFAULT_TENANT, DEFAULT_USER, Identity, TENANT_COOKIE, USER_COOKIE, parseIdentityCookies,
} from "@/lib/identity";

function writeCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; SameSite=Lax`;
}

export function useIdentity() {
  const qc = useQueryClient();
  const [identity, setState] = useState<Identity>(() =>
    typeof document === "undefined"
      ? { tenantId: DEFAULT_TENANT, userId: DEFAULT_USER }
      : parseIdentityCookies(document.cookie),
  );

  const setIdentity = useCallback(
    (next: Identity) => {
      writeCookie(TENANT_COOKIE, next.tenantId);
      writeCookie(USER_COOKIE, next.userId);
      setState(next);
      qc.invalidateQueries();
    },
    [qc],
  );

  return { identity, setIdentity };
}
```

- [ ] **Step 5: Implement layout components**

`components/layout/HealthDot.tsx`:
```tsx
"use client";
import { useHealth } from "@/hooks/useHealth";
import { cn } from "@/lib/cn";

export function HealthDot() {
  const { data, isError, isLoading } = useHealth();
  const ok = !!data && !isError;
  return (
    <span className="inline-flex items-center gap-2 text-xs text-muted">
      <span
        className={cn(
          "h-2 w-2 rounded-full",
          isLoading ? "bg-line" : ok ? "bg-good" : "bg-bad",
        )}
      />
      {isLoading ? "Checking…" : ok ? "Connected" : "Offline"}
    </span>
  );
}
```

`components/layout/SettingsPopover.tsx`:
```tsx
"use client";
import { useState } from "react";
import { Settings } from "lucide-react";
import { useIdentity } from "@/hooks/useIdentity";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export function SettingsPopover() {
  const { identity, setIdentity } = useIdentity();
  const [open, setOpen] = useState(false);
  const [tenantId, setTenant] = useState(identity.tenantId);
  const [userId, setUser] = useState(identity.userId);

  function save() {
    setIdentity({ tenantId: tenantId.trim() || "tenant_default", userId: userId.trim() || "user_default" });
    setOpen(false);
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex w-full items-center gap-2 rounded-control px-3 py-2 text-sm text-muted hover:bg-canvas"
      >
        <Settings className="h-4 w-4" />
        <span className="truncate">{identity.tenantId} / {identity.userId}</span>
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Identity">
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Tenant ID</label>
            <Input value={tenantId} onChange={(e) => setTenant(e.target.value)} placeholder="tenant_default" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">User ID</label>
            <Input value={userId} onChange={(e) => setUser(e.target.value)} placeholder="user_default" />
          </div>
          <p className="text-xs text-muted">
            Sent as X-Tenant-Id / X-User-Id on every request. Changing this reloads all data.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save}>Save</Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
```

`components/layout/Sidebar.tsx`:
```tsx
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageSquare, Database } from "lucide-react";
import { cn } from "@/lib/cn";
import { SettingsPopover } from "./SettingsPopover";

const nav = [
  { href: "/", label: "Chat", icon: MessageSquare },
  { href: "/sources", label: "Sources", icon: Database },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="flex h-screen w-60 flex-col border-r border-line bg-card">
      <div className="px-5 py-5">
        <span className="text-sm font-semibold">RAG Console</span>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-control px-3 py-2 text-sm",
                active ? "bg-accent-soft text-accent font-medium" : "text-muted hover:bg-canvas",
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-line p-3">
        <SettingsPopover />
      </div>
    </aside>
  );
}
```

`components/layout/TopBar.tsx`:
```tsx
import { HealthDot } from "./HealthDot";

export function TopBar({ title }: { title: string }) {
  return (
    <header className="flex items-center justify-between border-b border-line bg-card/60 px-8 py-4">
      <h1 className="text-lg font-semibold">{title}</h1>
      <HealthDot />
    </header>
  );
}
```

- [ ] **Step 6: Wire the shell into `app/layout.tsx`**

```tsx
import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { Sidebar } from "@/components/layout/Sidebar";

export const metadata: Metadata = {
  title: "RAG Console",
  description: "Console for the Extensible RAG ChatBot",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <div className="flex">
            <Sidebar />
            <div className="flex h-screen flex-1 flex-col overflow-hidden">{children}</div>
          </div>
        </Providers>
      </body>
    </html>
  );
}
```

- [ ] **Step 7: Run tests to verify they pass**

Run: `npm test -- hooks/useIdentity.test.tsx components/layout/HealthDot.test.tsx`
Expected: PASS (useIdentity 2, HealthDot 2).

- [ ] **Step 8: Typecheck, build, commit**

Run: `npm run typecheck && npm run build`
Expected: success.

```bash
git add -A
git commit -m "feat: add app shell with sidebar, settings, and health status"
```

---

### Task 7: Chat screen

**Files:**
- Create: `hooks/useChat.ts` (exports `chatReducer`, `useChat`), `components/chat/CitationChip.tsx`, `components/chat/MessageBubble.tsx`, `components/chat/SourcePicker.tsx`, `components/chat/ChatComposer.tsx`, `components/chat/ChatThread.tsx`, `hooks/useSources.ts`
- Modify: `app/page.tsx` (Chat page)
- Test: `hooks/useChat.test.ts`, `components/chat/MessageBubble.test.tsx`

**Interfaces:**
- Consumes: `api`, `qk`, types, UI primitives.
- Produces (`hooks/useChat.ts`):
  - `ChatMessage = { id: string } & ({ role: "user"; content: string } | { role: "assistant"; content: string; citations: Citation[]; grounded: boolean } | { role: "pending" } | { role: "error"; content: string })`
  - `ChatState = { conversationId: string | null; messages: ChatMessage[] }`
  - `chatReducer(state, action)` with actions `send`, `receive`, `error`, `reset`
  - `useChat(): { state; send: (content, sourceIds) => void; reset: () => void; isSending: boolean }`
- Produces (`hooks/useSources.ts`): `useSources(): UseQueryResult<Source[]>`

- [ ] **Step 1: Write the failing reducer test**

`hooks/useChat.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { chatReducer, ChatState } from "./useChat";

const empty: ChatState = { conversationId: null, messages: [] };

describe("chatReducer", () => {
  it("appends a user message and a pending placeholder on send", () => {
    const next = chatReducer(empty, { type: "send", id: "p1", content: "hi" });
    expect(next.messages).toHaveLength(2);
    expect(next.messages[0]).toMatchObject({ role: "user", content: "hi" });
    expect(next.messages[1]).toMatchObject({ role: "pending" });
  });

  it("replaces the pending placeholder with the assistant answer and stores conversationId", () => {
    const sent = chatReducer(empty, { type: "send", id: "p1", content: "hi" });
    const next = chatReducer(sent, {
      type: "receive",
      result: { conversation_id: "c1", answer: "hello", citations: [], grounded: true },
    });
    expect(next.conversationId).toBe("c1");
    expect(next.messages).toHaveLength(2);
    expect(next.messages[1]).toMatchObject({ role: "assistant", content: "hello", grounded: true });
  });

  it("replaces the pending placeholder with an error on failure", () => {
    const sent = chatReducer(empty, { type: "send", id: "p1", content: "hi" });
    const next = chatReducer(sent, { type: "error", message: "boom" });
    expect(next.messages[1]).toMatchObject({ role: "error", content: "boom" });
  });

  it("clears everything on reset", () => {
    const sent = chatReducer(empty, { type: "send", id: "p1", content: "hi" });
    expect(chatReducer(sent, { type: "reset" })).toEqual(empty);
  });
});
```

- [ ] **Step 2: Run the reducer test to verify it fails**

Run: `npm test -- hooks/useChat.test.ts`
Expected: FAIL — cannot resolve `./useChat`.

- [ ] **Step 3: Implement `hooks/useChat.ts`**

```ts
"use client";
import { useReducer } from "react";
import { useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ChatResult, Citation } from "@/lib/types";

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
    case "reset":
      return { conversationId: null, messages: [] };
  }
}

export function useChat() {
  const [state, dispatch] = useReducer(chatReducer, { conversationId: null, messages: [] });

  const mutation = useMutation({
    mutationFn: (vars: { content: string; sourceIds: string[]; conversationId: string | null }) =>
      api.chat({
        message: vars.content,
        conversation_id: vars.conversationId,
        selected_source_ids: vars.sourceIds,
      }),
    onSuccess: (result) => dispatch({ type: "receive", result }),
    onError: (err: Error) => dispatch({ type: "error", message: err.message }),
  });

  function send(content: string, sourceIds: string[]) {
    const id = `${Date.now()}`;
    dispatch({ type: "send", id, content });
    mutation.mutate({ content, sourceIds, conversationId: state.conversationId });
  }

  return { state, send, reset: () => dispatch({ type: "reset" }), isSending: mutation.isPending };
}
```

- [ ] **Step 4: Run the reducer test to verify it passes**

Run: `npm test -- hooks/useChat.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Implement `hooks/useSources.ts`**

```ts
"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";

export function useSources() {
  return useQuery({ queryKey: qk.sources, queryFn: api.listSources });
}
```

- [ ] **Step 6: Write the failing MessageBubble test**

`components/chat/MessageBubble.test.tsx`:
```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MessageBubble } from "./MessageBubble";

describe("MessageBubble", () => {
  it("renders an assistant answer with grounded badge and citation chips", () => {
    render(
      <MessageBubble
        message={{
          id: "a1",
          role: "assistant",
          content: "The escalation policy pages the on-call lead.",
          grounded: true,
          citations: [
            { document_id: "d1", source_id: "s1", uri: "doc://1", title: "Handbook", page_number: 2 },
          ],
        }}
      />,
    );
    expect(screen.getByText(/escalation policy/i)).toBeInTheDocument();
    expect(screen.getByText(/grounded/i)).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument(); // citation chip index
  });

  it("renders a user message", () => {
    render(<MessageBubble message={{ id: "u1", role: "user", content: "hello there" }} />);
    expect(screen.getByText("hello there")).toBeInTheDocument();
  });
});
```

- [ ] **Step 7: Run the MessageBubble test to verify it fails**

Run: `npm test -- components/chat/MessageBubble.test.tsx`
Expected: FAIL — modules not found.

- [ ] **Step 8: Implement chat components**

`components/chat/CitationChip.tsx`:
```tsx
"use client";
import { useState } from "react";
import type { Citation } from "@/lib/types";

export function CitationChip({ index, citation }: { index: number; citation: Citation }) {
  const [open, setOpen] = useState(false);
  const label = citation.title || citation.uri || citation.document_id || "source";
  return (
    <span className="relative inline-block">
      <button
        onClick={() => setOpen((v) => !v)}
        className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent hover:opacity-80"
      >
        {index}
      </button>
      {open && (
        <span className="absolute bottom-full left-0 z-10 mb-1 block w-64 rounded-control border border-line bg-card p-3 text-left text-xs shadow-pop">
          <span className="block font-medium text-ink">{label}</span>
          {citation.uri && <span className="mt-1 block break-all text-muted">{citation.uri}</span>}
          {citation.page_number != null && (
            <span className="mt-1 block text-muted">Page {citation.page_number}</span>
          )}
        </span>
      )}
    </span>
  );
}
```

`components/chat/MessageBubble.tsx`:
```tsx
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { CitationChip } from "./CitationChip";
import type { ChatMessage } from "@/hooks/useChat";

export function MessageBubble({ message }: { message: ChatMessage }) {
  if (message.role === "pending") {
    return (
      <div className="flex justify-start">
        <div className="rounded-card bg-card px-4 py-3 shadow-soft">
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
          isUser ? "bg-accent text-accent-fg" : "bg-card text-ink shadow-soft",
          message.role === "error" && "bg-bad-soft text-bad",
        )}
      >
        <p className="whitespace-pre-wrap">{message.content}</p>
        {message.role === "assistant" && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge tone={message.grounded ? "good" : "neutral"}>
              {message.grounded ? "grounded" : "ungrounded"}
            </Badge>
            {message.citations.map((c, i) => (
              <CitationChip key={i} index={i + 1} citation={c} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
```

`components/chat/SourcePicker.tsx`:
```tsx
"use client";
import type { Source } from "@/lib/types";
import { cn } from "@/lib/cn";

export function SourcePicker({
  sources, selected, onToggle,
}: {
  sources: Source[];
  selected: string[];
  onToggle: (id: string) => void;
}) {
  if (sources.length === 0) {
    return <p className="text-xs text-muted">No sources yet — add one under Sources.</p>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {sources.map((s) => {
        const on = selected.includes(s.id);
        return (
          <button
            key={s.id}
            onClick={() => onToggle(s.id)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs transition",
              on ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:bg-canvas",
            )}
          >
            {s.name}
          </button>
        );
      })}
    </div>
  );
}
```

`components/chat/ChatComposer.tsx`:
```tsx
"use client";
import { useState } from "react";
import { Send } from "lucide-react";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";

export function ChatComposer({
  onSend, disabled,
}: {
  onSend: (text: string) => void;
  disabled: boolean;
}) {
  const [text, setText] = useState("");
  function submit() {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setText("");
  }
  return (
    <div className="flex items-end gap-2 border-t border-line bg-card p-4">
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
        className="max-h-40 resize-none"
      />
      <Button onClick={submit} loading={disabled} disabled={disabled}>
        <Send className="h-4 w-4" /> Ask
      </Button>
    </div>
  );
}
```

`components/chat/ChatThread.tsx`:
```tsx
"use client";
import { MessageSquare } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { MessageBubble } from "./MessageBubble";
import type { ChatMessage } from "@/hooks/useChat";

export function ChatThread({ messages }: { messages: ChatMessage[] }) {
  if (messages.length === 0) {
    return (
      <EmptyState
        icon={<MessageSquare className="h-6 w-6" />}
        title="Start a conversation"
        description="Pick one or more sources above, then ask a question. Answers cite the documents they came from."
      />
    );
  }
  return (
    <div className="space-y-4">
      {messages.map((m) => (
        <MessageBubble key={m.id} message={m} />
      ))}
    </div>
  );
}
```

- [ ] **Step 9: Implement the Chat page `app/page.tsx`**

```tsx
"use client";
import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Button } from "@/components/ui/Button";
import { SourcePicker } from "@/components/chat/SourcePicker";
import { ChatThread } from "@/components/chat/ChatThread";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { useChat } from "@/hooks/useChat";
import { useSources } from "@/hooks/useSources";

export default function ChatPage() {
  const { data: sources = [] } = useSources();
  const { state, send, reset, isSending } = useChat();
  const [selected, setSelected] = useState<string[]>([]);

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  return (
    <>
      <TopBar title="Chat" />
      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-line bg-card/60 px-8 py-3">
          <SourcePicker sources={sources} selected={selected} onToggle={toggle} />
          <Button variant="outline" onClick={reset} className="shrink-0">
            <RotateCcw className="h-4 w-4" /> New
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto px-8 py-6">
          <div className="mx-auto max-w-3xl">
            <ChatThread messages={state.messages} />
          </div>
        </div>
        <div className="mx-auto w-full max-w-3xl px-8 pb-6">
          <ChatComposer onSend={(text) => send(text, selected)} disabled={isSending} />
        </div>
      </div>
    </>
  );
}
```

- [ ] **Step 10: Run chat tests to verify they pass**

Run: `npm test -- hooks/useChat.test.ts components/chat/MessageBubble.test.tsx`
Expected: PASS (reducer 4, MessageBubble 2).

- [ ] **Step 11: Typecheck, build, commit**

Run: `npm run typecheck && npm run build`
Expected: success.

```bash
git add -A
git commit -m "feat: add chat screen with citations and grounded badge"
```

---

### Task 8: Sources list & create

**Files:**
- Create: `hooks/useCreateSource.ts`, `components/sources/SourceCard.tsx`, `components/sources/CreateSourceDialog.tsx`
- Modify: `app/sources/page.tsx`
- Test: `components/sources/CreateSourceDialog.test.tsx`

**Interfaces:**
- Consumes: `api`, `qk`, `useSources`, types, UI primitives.
- Produces (`hooks/useCreateSource.ts`): `useCreateSource(): UseMutationResult<Source, Error, CreateSourceInput>` — invalidates `qk.sources` on success.
- Produces: `CreateSourceDialog({ open, onClose })` — builds a `CreateSourceInput` and calls the mutation. Guided fields for `local_path` (path, recursive, include globs) and `url` (url); an "Advanced (raw JSON)" toggle edits `config` directly. `SourceCard({ source })`.

- [ ] **Step 1: Implement `hooks/useCreateSource.ts`**

```ts
"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";
import type { CreateSourceInput } from "@/lib/types";

export function useCreateSource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSourceInput) => api.createSource(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.sources }),
  });
}
```

- [ ] **Step 2: Write the failing CreateSourceDialog test**

`components/sources/CreateSourceDialog.test.tsx`:
```tsx
import { describe, it, expect, vi, afterEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithClient } from "@/test/utils";
import { CreateSourceDialog } from "./CreateSourceDialog";

afterEach(() => vi.restoreAllMocks());

function stubCreate() {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true, status: 200, text: async () => JSON.stringify({ id: "s1" }),
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("CreateSourceDialog", () => {
  it("submits a local_path source built from guided fields", async () => {
    const fetchMock = stubCreate();
    renderWithClient(<CreateSourceDialog open onClose={() => {}} />);
    await userEvent.type(screen.getByLabelText(/name/i), "Handbook");
    await userEvent.selectOptions(screen.getByLabelText(/type/i), "local_path");
    await userEvent.type(screen.getByLabelText(/path/i), "/tmp/docs");
    await userEvent.click(screen.getByRole("button", { name: /create/i }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/backend/sources");
    const body = JSON.parse(init.body);
    expect(body.name).toBe("Handbook");
    expect(body.source_type).toBe("local_path");
    expect(body.config.path).toBe("/tmp/docs");
  });

  it("submits raw JSON config when advanced mode is on", async () => {
    const fetchMock = stubCreate();
    renderWithClient(<CreateSourceDialog open onClose={() => {}} />);
    await userEvent.type(screen.getByLabelText(/name/i), "API");
    await userEvent.selectOptions(screen.getByLabelText(/type/i), "url");
    await userEvent.click(screen.getByLabelText(/advanced/i));
    const json = screen.getByLabelText(/config json/i);
    await userEvent.clear(json);
    await userEvent.type(json, '{{"url":"https://x.com"}');
    await userEvent.click(screen.getByRole("button", { name: /create/i }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.config).toEqual({ url: "https://x.com" });
  });
});
```

Note: `userEvent.type` treats `{{` as a literal `{`.

- [ ] **Step 3: Run the test to verify it fails**

Run: `npm test -- components/sources/CreateSourceDialog.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 4: Implement `components/sources/CreateSourceDialog.tsx`**

```tsx
"use client";
import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useCreateSource } from "@/hooks/useCreateSource";
import type { CreateSourceInput, SourceType, SyncMode } from "@/lib/types";

const SOURCE_TYPES: { value: SourceType; label: string }[] = [
  { value: "local_path", label: "Local path" },
  { value: "url", label: "URL" },
  { value: "s3", label: "S3" },
  { value: "database", label: "Database" },
  { value: "remote_path", label: "Remote path" },
  { value: "google_drive", label: "Google Drive" },
  { value: "notion", label: "Notion" },
];

const SYNC_MODES: { value: SyncMode; label: string }[] = [
  { value: "manual", label: "Manual" },
  { value: "every_15_minutes", label: "Every 15 minutes" },
  { value: "hourly", label: "Hourly" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

export function CreateSourceDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useCreateSource();
  const [name, setName] = useState("");
  const [type, setType] = useState<SourceType>("local_path");
  const [mode, setMode] = useState<SyncMode>("manual");
  const [advanced, setAdvanced] = useState(false);
  const [path, setPath] = useState("");
  const [recursive, setRecursive] = useState(true);
  const [globs, setGlobs] = useState("**/*.md, **/*.txt");
  const [url, setUrl] = useState("");
  const [rawJson, setRawJson] = useState("{}");
  const [error, setError] = useState<string | null>(null);

  function buildConfig(): Record<string, unknown> {
    if (advanced) return JSON.parse(rawJson);
    if (type === "local_path") {
      return {
        path,
        recursive,
        include_globs: globs.split(",").map((g) => g.trim()).filter(Boolean),
      };
    }
    if (type === "url") return { url };
    return {};
  }

  async function submit() {
    setError(null);
    let config: Record<string, unknown>;
    try {
      config = buildConfig();
    } catch {
      setError("Config JSON is invalid.");
      return;
    }
    const input: CreateSourceInput = {
      name,
      source_type: type,
      config,
      sync_policy: { mode, enabled: true },
    };
    try {
      await create.mutateAsync(input);
      onClose();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const guided = !advanced && (type === "local_path" || type === "url");

  return (
    <Dialog open={open} onClose={onClose} title="New source">
      <div className="space-y-4">
        <Field label="Name" htmlFor="src-name">
          <Input id="src-name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Type" htmlFor="src-type">
          <Select
            id="src-type"
            options={SOURCE_TYPES}
            value={type}
            onChange={(e) => setType(e.target.value as SourceType)}
          />
        </Field>

        {guided && type === "local_path" && (
          <>
            <Field label="Path" htmlFor="src-path">
              <Input id="src-path" value={path} onChange={(e) => setPath(e.target.value)} placeholder="/tmp/docs" />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={recursive} onChange={(e) => setRecursive(e.target.checked)} />
              Recursive
            </label>
            <Field label="Include globs (comma separated)" htmlFor="src-globs">
              <Input id="src-globs" value={globs} onChange={(e) => setGlobs(e.target.value)} />
            </Field>
          </>
        )}
        {guided && type === "url" && (
          <Field label="URL" htmlFor="src-url">
            <Input id="src-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" />
          </Field>
        )}

        {!guided && (
          <Field label="Config JSON" htmlFor="src-json">
            <Textarea
              id="src-json"
              rows={5}
              className="font-mono text-xs"
              value={rawJson}
              onChange={(e) => setRawJson(e.target.value)}
            />
          </Field>
        )}

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={advanced} onChange={(e) => setAdvanced(e.target.checked)} />
          Advanced (raw JSON config)
        </label>

        <Field label="Sync mode" htmlFor="src-mode">
          <Select id="src-mode" options={SYNC_MODES} value={mode} onChange={(e) => setMode(e.target.value as SyncMode)} />
        </Field>

        {error && <p className="text-sm text-bad">{error}</p>}

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} loading={create.isPending}>Create</Button>
        </div>
      </div>
    </Dialog>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium">{label}</label>
      {children}
    </div>
  );
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `npm test -- components/sources/CreateSourceDialog.test.tsx`
Expected: PASS (2 tests).

- [ ] **Step 6: Implement `components/sources/SourceCard.tsx`**

```tsx
import Link from "next/link";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { Source } from "@/lib/types";

export function SourceCard({ source }: { source: Source }) {
  return (
    <Card className="transition hover:shadow-pop">
      <CardBody className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/sources/${source.id}`} className="text-sm font-semibold hover:text-accent">
            {source.name}
          </Link>
          <Badge tone={source.enabled ? "good" : "neutral"}>
            {source.enabled ? "enabled" : "disabled"}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-muted">
          <Badge tone="accent">{source.source_type}</Badge>
          {source.sync_policy && <Badge tone="neutral">{source.sync_policy.mode}</Badge>}
        </div>
        <Link href={`/sources/${source.id}`} className="block text-xs font-medium text-accent">
          Open →
        </Link>
      </CardBody>
    </Card>
  );
}
```

- [ ] **Step 7: Implement `app/sources/page.tsx`**

```tsx
"use client";
import { useState } from "react";
import { Database, Plus } from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { SourceCard } from "@/components/sources/SourceCard";
import { CreateSourceDialog } from "@/components/sources/CreateSourceDialog";
import { useSources } from "@/hooks/useSources";

export default function SourcesPage() {
  const { data: sources, isLoading, isError, error, refetch } = useSources();
  const [open, setOpen] = useState(false);

  return (
    <>
      <TopBar title="Sources" />
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mb-6 flex justify-end">
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> New source
          </Button>
        </div>

        {isLoading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-32" />)}
          </div>
        )}

        {isError && (
          <EmptyState
            title="Couldn’t load sources"
            description={(error as Error).message}
            action={<Button variant="outline" onClick={() => refetch()}>Retry</Button>}
          />
        )}

        {sources && sources.length === 0 && (
          <EmptyState
            icon={<Database className="h-6 w-6" />}
            title="No sources yet"
            description="Add a source to ingest and index documents for retrieval."
            action={<Button onClick={() => setOpen(true)}>New source</Button>}
          />
        )}

        {sources && sources.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sources.map((s) => <SourceCard key={s.id} source={s} />)}
          </div>
        )}
      </div>
      <CreateSourceDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
```

- [ ] **Step 8: Typecheck, build, commit**

Run: `npm run typecheck && npm run build`
Expected: success.

```bash
git add -A
git commit -m "feat: add sources list and create dialog"
```

---

### Task 9: Source detail & sync

**Files:**
- Create: `hooks/useSource.ts`, `hooks/useDocuments.ts`, `hooks/useSyncSource.ts`, `hooks/useSyncJob.ts`, `hooks/useLastSyncJob.ts`, `components/sources/SyncPanel.tsx`, `components/documents/DocumentList.tsx`
- Modify: `app/sources/[id]/page.tsx`
- Test: `hooks/useSyncJob.test.tsx`

**Interfaces:**
- Consumes: `api`, `qk`, types, UI primitives.
- Produces:
  - `useSource(id): UseQueryResult<Source>`
  - `useDocuments(sourceId): UseQueryResult<DocumentRecord[]>`
  - `useSyncSource(sourceId): UseMutationResult<ManualSyncResult, Error, void>` — invalidates documents on success.
  - `useSyncJob(jobId: string | null): UseQueryResult<SyncJob>` — `enabled` only when `jobId` set; `refetchInterval` 1500ms while non-terminal, `false` once terminal.
  - `useLastSyncJob(sourceId): { jobId: string | null; setJobId: (id: string) => void }` — backed by `localStorage` key `cb_lastsync_<sourceId>`.

- [ ] **Step 1: Implement the read hooks**

`hooks/useSource.ts`:
```ts
"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";

export function useSource(id: string) {
  return useQuery({ queryKey: qk.source(id), queryFn: () => api.getSource(id) });
}
```

`hooks/useDocuments.ts`:
```ts
"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";

export function useDocuments(sourceId: string) {
  return useQuery({ queryKey: qk.documents(sourceId), queryFn: () => api.listDocuments(sourceId) });
}
```

`hooks/useSyncSource.ts`:
```ts
"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";

export function useSyncSource(sourceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.syncSource(sourceId),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.documents(sourceId) }),
  });
}
```

`hooks/useLastSyncJob.ts`:
```ts
"use client";
import { useState } from "react";

export function useLastSyncJob(sourceId: string) {
  const key = `cb_lastsync_${sourceId}`;
  const [jobId, setState] = useState<string | null>(() =>
    typeof window === "undefined" ? null : window.localStorage.getItem(key),
  );
  function setJobId(id: string) {
    window.localStorage.setItem(key, id);
    setState(id);
  }
  return { jobId, setJobId };
}
```

- [ ] **Step 2: Write the failing useSyncJob test**

`hooks/useSyncJob.test.tsx`:
```tsx
import { describe, it, expect, vi, afterEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useSyncJob } from "./useSyncJob";

afterEach(() => vi.restoreAllMocks());

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("useSyncJob", () => {
  it("is disabled when jobId is null", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useSyncJob(null), { wrapper });
    expect(result.current.fetchStatus).toBe("idle");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fetches the job when jobId is set", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({ id: "j1", status: "success", stats: {}, errors: [] }),
      }),
    );
    const { result } = renderHook(() => useSyncJob("j1"), { wrapper });
    await waitFor(() => expect(result.current.data?.status).toBe("success"));
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `npm test -- hooks/useSyncJob.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 4: Implement `hooks/useSyncJob.ts`**

```ts
"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";
import { isTerminalStatus } from "@/lib/types";

export function useSyncJob(jobId: string | null) {
  return useQuery({
    queryKey: jobId ? qk.syncJob(jobId) : ["sync-jobs", "none"],
    queryFn: () => api.getSyncJob(jobId as string),
    enabled: !!jobId,
    refetchInterval: (query) => (isTerminalStatus(query.state.data?.status) ? false : 1500),
  });
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `npm test -- hooks/useSyncJob.test.tsx`
Expected: PASS (2 tests).

- [ ] **Step 6: Implement `components/sources/SyncPanel.tsx`**

```tsx
"use client";
import { RefreshCw } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useSyncSource } from "@/hooks/useSyncSource";
import { useSyncJob } from "@/hooks/useSyncJob";
import { useLastSyncJob } from "@/hooks/useLastSyncJob";
import type { SyncJobStatus } from "@/lib/types";

const tone: Record<SyncJobStatus, "neutral" | "accent" | "good" | "warn" | "bad"> = {
  pending: "neutral",
  running: "accent",
  success: "good",
  partial_success: "warn",
  failed: "bad",
  cancelled: "neutral",
};

export function SyncPanel({ sourceId }: { sourceId: string }) {
  const sync = useSyncSource(sourceId);
  const { jobId, setJobId } = useLastSyncJob(sourceId);
  const { data: job } = useSyncJob(jobId);

  async function run() {
    const result = await sync.mutateAsync();
    setJobId(result.sync_job_id);
  }

  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <span className="text-sm font-semibold">Sync</span>
        <Button onClick={run} loading={sync.isPending}>
          <RefreshCw className="h-4 w-4" /> Sync now
        </Button>
      </CardHeader>
      <CardBody>
        {!job && <p className="text-sm text-muted">No sync run in this session yet.</p>}
        {job && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-muted">Latest job</span>
              <Badge tone={tone[job.status]}>{job.status}</Badge>
              <span className="font-mono text-xs text-muted">{job.id}</span>
            </div>
            {Object.keys(job.stats).length > 0 && (
              <pre className="overflow-x-auto rounded-control bg-canvas p-3 font-mono text-xs">
                {JSON.stringify(job.stats, null, 2)}
              </pre>
            )}
            {job.errors.length > 0 && (
              <pre className="overflow-x-auto rounded-control bg-bad-soft p-3 font-mono text-xs text-bad">
                {JSON.stringify(job.errors, null, 2)}
              </pre>
            )}
          </div>
        )}
      </CardBody>
    </Card>
  );
}
```

- [ ] **Step 7: Implement `components/documents/DocumentList.tsx`**

```tsx
import Link from "next/link";
import { Card, CardBody } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import type { DocumentRecord } from "@/lib/types";

export function DocumentList({ documents }: { documents: DocumentRecord[] }) {
  if (documents.length === 0) {
    return <EmptyState title="No documents synced yet" description="Run a sync to ingest documents from this source." />;
  }
  return (
    <div className="space-y-2">
      {documents.map((d) => (
        <Link key={d.id} href={`/documents/${d.id}`} className="block">
          <Card className="transition hover:shadow-pop">
            <CardBody className="flex items-center justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{d.title || d.uri}</p>
                <p className="truncate font-mono text-xs text-muted">{d.uri}</p>
              </div>
              <span className="shrink-0 text-xs text-muted">{d.mime_type ?? "—"}</span>
            </CardBody>
          </Card>
        </Link>
      ))}
    </div>
  );
}
```

- [ ] **Step 8: Implement `app/sources/[id]/page.tsx`**

```tsx
"use client";
import { use } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { SyncPanel } from "@/components/sources/SyncPanel";
import { DocumentList } from "@/components/documents/DocumentList";
import { useSource } from "@/hooks/useSource";
import { useDocuments } from "@/hooks/useDocuments";

export default function SourceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: source, isLoading, isError, error, refetch } = useSource(id);
  const { data: documents = [] } = useDocuments(id);

  return (
    <>
      <TopBar title={source?.name ?? "Source"} />
      <div className="flex-1 overflow-y-auto px-8 py-6">
        {isLoading && <Skeleton className="h-40" />}
        {isError && (
          <EmptyState
            title="Couldn’t load source"
            description={(error as Error).message}
            action={<Button variant="outline" onClick={() => refetch()}>Retry</Button>}
          />
        )}
        {source && (
          <div className="space-y-6">
            <Card>
              <CardHeader className="flex items-center gap-2">
                <span className="text-sm font-semibold">Configuration</span>
                <Badge tone="accent">{source.source_type}</Badge>
                {source.sync_policy && <Badge tone="neutral">{source.sync_policy.mode}</Badge>}
              </CardHeader>
              <CardBody>
                <pre className="overflow-x-auto rounded-control bg-canvas p-3 font-mono text-xs">
                  {JSON.stringify(source.config, null, 2)}
                </pre>
              </CardBody>
            </Card>

            <SyncPanel sourceId={id} />

            <div>
              <h2 className="mb-3 text-sm font-semibold">Documents</h2>
              <DocumentList documents={documents} />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
```

- [ ] **Step 9: Typecheck, build, commit**

Run: `npm run typecheck && npm run build`
Expected: success.

```bash
git add -A
git commit -m "feat: add source detail with sync polling and documents"
```

---

### Task 10: Document detail (chunks)

**Files:**
- Create: `hooks/useChunks.ts`, `components/documents/ChunkCard.tsx`
- Modify: `app/documents/[id]/page.tsx`
- Test: `components/documents/ChunkCard.test.tsx`

**Interfaces:**
- Consumes: `api`, `qk`, types, UI primitives.
- Produces: `useChunks(documentId): UseQueryResult<ChunkRecord[]>`; `ChunkCard({ chunk })`.

- [ ] **Step 1: Implement `hooks/useChunks.ts`**

```ts
"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";

export function useChunks(documentId: string) {
  return useQuery({ queryKey: qk.chunks(documentId), queryFn: () => api.listChunks(documentId) });
}
```

- [ ] **Step 2: Write the failing ChunkCard test**

`components/documents/ChunkCard.test.tsx`:
```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ChunkCard } from "./ChunkCard";

describe("ChunkCard", () => {
  it("renders the chunk index and text", () => {
    render(
      <ChunkCard
        chunk={{
          id: "c1", tenant_id: "t", source_id: "s", document_id: "d",
          chunk_index: 3, text: "Critical incidents page the on-call lead.", metadata: {},
        }}
      />,
    );
    expect(screen.getByText("#3")).toBeInTheDocument();
    expect(screen.getByText(/critical incidents/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `npm test -- components/documents/ChunkCard.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 4: Implement `components/documents/ChunkCard.tsx`**

```tsx
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { ChunkRecord } from "@/lib/types";

export function ChunkCard({ chunk }: { chunk: ChunkRecord }) {
  return (
    <Card>
      <CardBody className="space-y-2">
        <Badge tone="neutral">#{chunk.chunk_index}</Badge>
        <p className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-ink">{chunk.text}</p>
        {Object.keys(chunk.metadata).length > 0 && (
          <pre className="overflow-x-auto rounded-control bg-canvas p-2 font-mono text-[11px] text-muted">
            {JSON.stringify(chunk.metadata, null, 2)}
          </pre>
        )}
      </CardBody>
    </Card>
  );
}
```

- [ ] **Step 5: Implement `app/documents/[id]/page.tsx`**

```tsx
"use client";
import { use } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { ChunkCard } from "@/components/documents/ChunkCard";
import { useChunks } from "@/hooks/useChunks";

export default function DocumentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: chunks, isLoading, isError, error, refetch } = useChunks(id);

  return (
    <>
      <TopBar title="Document" />
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mx-auto max-w-3xl space-y-3">
          {isLoading && [0, 1, 2].map((i) => <Skeleton key={i} className="h-24" />)}
          {isError && (
            <EmptyState
              title="Couldn’t load chunks"
              description={(error as Error).message}
              action={<Button variant="outline" onClick={() => refetch()}>Retry</Button>}
            />
          )}
          {chunks && chunks.length === 0 && <EmptyState title="No chunks for this document" />}
          {chunks && chunks.map((c) => <ChunkCard key={c.id} chunk={c} />)}
        </div>
      </div>
    </>
  );
}
```

- [ ] **Step 6: Run the test to verify it passes**

Run: `npm test -- components/documents/ChunkCard.test.tsx`
Expected: PASS (1 test).

- [ ] **Step 7: Typecheck, build, commit**

Run: `npm run typecheck && npm run build`
Expected: success.

```bash
git add -A
git commit -m "feat: add document detail with chunk browsing"
```

---

### Task 11: Backend-unreachable banner, README, final verification

**Files:**
- Create: `components/layout/OfflineBanner.tsx`, `README.md`
- Modify: `app/layout.tsx` (mount the banner)
- Test: `components/layout/OfflineBanner.test.tsx`

**Interfaces:**
- Consumes: `useHealth`.
- Produces: `OfflineBanner()` — renders a dismissible-free banner only when health is in error.

- [ ] **Step 1: Write the failing OfflineBanner test**

`components/layout/OfflineBanner.test.tsx`:
```tsx
import { describe, it, expect, vi, afterEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { renderWithClient } from "@/test/utils";
import { OfflineBanner } from "./OfflineBanner";

afterEach(() => vi.restoreAllMocks());

describe("OfflineBanner", () => {
  it("shows a banner when health fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    renderWithClient(<OfflineBanner />);
    await waitFor(() =>
      expect(screen.getByText(/can’t reach the backend/i)).toBeInTheDocument(),
    );
  });

  it("renders nothing when health is ok", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ status: "ok", registered_source_types: [] }),
      }),
    );
    const { container } = renderWithClient(<OfflineBanner />);
    await waitFor(() => expect(container).toBeTruthy());
    expect(screen.queryByText(/can’t reach the backend/i)).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- components/layout/OfflineBanner.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `components/layout/OfflineBanner.tsx`**

```tsx
"use client";
import { AlertTriangle } from "lucide-react";
import { useHealth } from "@/hooks/useHealth";

export function OfflineBanner() {
  const { isError } = useHealth();
  if (!isError) return null;
  return (
    <div className="flex items-center gap-2 bg-bad-soft px-8 py-2 text-sm text-bad">
      <AlertTriangle className="h-4 w-4" />
      Can’t reach the backend. Check that the API is running and BACKEND_URL is correct.
    </div>
  );
}
```

- [ ] **Step 4: Mount the banner in `app/layout.tsx`**

Replace the layout body content so the banner sits above the page content:
```tsx
import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { Sidebar } from "@/components/layout/Sidebar";
import { OfflineBanner } from "@/components/layout/OfflineBanner";

export const metadata: Metadata = {
  title: "RAG Console",
  description: "Console for the Extensible RAG ChatBot",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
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

- [ ] **Step 5: Run the test to verify it passes**

Run: `npm test -- components/layout/OfflineBanner.test.tsx`
Expected: PASS (2 tests).

- [ ] **Step 6: Write `README.md`**

````markdown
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
````

- [ ] **Step 7: Full verification gate**

Run: `npm test`
Expected: ALL test files pass.

Run: `npm run typecheck && npm run lint && npm run build`
Expected: all succeed with no errors.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add offline banner and project README"
```

---

## Self-Review

**Spec coverage** (spec → task):
- Stack (Next 15, Tailwind v4, TanStack Query, Lucide, Vitest) → Task 1.
- Proxy + no-CORS + `BACKEND_URL` → Task 3.
- Identity cookies + Settings popover → Tasks 2, 6.
- Typed API client over proxy → Task 4.
- UI primitives / soft-modern tokens → Tasks 1 (tokens), 5 (primitives).
- App shell, sidebar, health dot/banner → Tasks 6, 11.
- Chat (client-side thread, citations, grounded badge, new conversation) → Task 7.
- Sources list + guided/raw-JSON create → Task 8.
- Source detail + sync polling + documents → Task 9.
- Document detail + chunks → Task 10.
- Errors (toasts/inline retry + offline banner), empty states, loading skeletons → folded into Tasks 8–11 (inline retry + empty/skeleton states) and Task 11 (offline banner). Note: the spec mentioned toasts; this plan uses inline error states + the offline banner instead of a toast system to keep the dependency surface minimal. Action errors in the create dialog surface inline; chat errors render as an error bubble.
- Testing targets (reducer, citations, create form, sync poll) → Tasks 7, 8, 9 (plus identity, proxy, api, primitives).
- Out of scope (auth, streaming, dark theme, source edit/delete, OpenAPI client) → not implemented, consistent with spec.

**Placeholder scan:** No TBD/TODO; every code step contains complete code; every test step contains real assertions.

**Type consistency:** `api.*` names match between `lib/api.ts` (Task 4) and all hooks. `qk` keys consistent (Task 2 ↔ hooks). `ChatMessage`/`chatReducer`/`ChatState` consistent between Task 7 definition and its test. `isTerminalStatus` defined in Task 2, used in Task 9. `CreateSourceInput`/`SyncMode`/`SourceType` consistent across Tasks 2, 8. `Identity` shape consistent across Tasks 2, 3, 6.

**Deviation noted:** Toasts (mentioned in spec §8) are replaced by inline error states + offline banner to avoid an extra toast dependency/provider. If a global toast is desired later, add a `ToastProvider` in `app/providers.tsx`.
