# Citation Pills Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace numbered citation chips with titled pill links that navigate to `/documents/[id]`, showing 3 collapsed by default with a `+N more` expand toggle.

**Architecture:** A new `CitationPills` component handles deduplication, collapse/expand, and renders each citation as a Next.js `Link` (if `document_id` exists) or a plain `span`. It replaces `CitationChip` entirely; `MessageBubble` swaps the import and call site.

**Tech Stack:** Next.js 14 App Router, React, TypeScript, Vitest + Testing Library

## Global Constraints

- Styling uses existing Tailwind design tokens only (`bg-accent-soft`, `text-accent`, `text-muted`, `bg-canvas`, `rounded-full`, etc.) — no new colours
- Truncate pill label at 32 chars with `…`
- Collapse limit is exactly 3
- Expand is one-way (no re-collapse)
- Deduplicate by `document_id` before rendering; citations with no `document_id` are kept but rendered as non-navigable `<span>`

---

### Task 1: Create CitationPills component with full test coverage

**Files:**
- Create: `components/chat/CitationPills.tsx`
- Create: `components/chat/CitationPills.test.tsx`

**Interfaces:**
- Produces: `CitationPills({ citations: Citation[] }): JSX.Element` — imported by Task 2

- [ ] **Step 1: Write the failing tests**

Create `components/chat/CitationPills.test.tsx`:

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CitationPills } from "./CitationPills";
import type { Citation } from "@/lib/types";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

const cite = (overrides: Partial<Citation> = {}): Citation => ({
  document_id: "d1",
  source_id: "s1",
  uri: "doc://1",
  title: "Handbook",
  page_number: null,
  ...overrides,
});

describe("CitationPills", () => {
  it("renders a link with the citation title", () => {
    render(<CitationPills citations={[cite({ title: "Handbook", document_id: "d1" })]} />);
    const link = screen.getByRole("link", { name: "Handbook" });
    expect(link).toHaveAttribute("href", "/documents/d1");
  });

  it("falls back to uri when title is null", () => {
    render(<CitationPills citations={[cite({ title: null, uri: "doc://x", document_id: "d1" })]} />);
    expect(screen.getByRole("link", { name: "doc://x" })).toBeInTheDocument();
  });

  it("falls back to 'Source' when title and uri are null", () => {
    render(<CitationPills citations={[cite({ title: null, uri: null, document_id: "d1" })]} />);
    expect(screen.getByRole("link", { name: "Source" })).toBeInTheDocument();
  });

  it("truncates labels longer than 32 chars", () => {
    const long = "A".repeat(40);
    render(<CitationPills citations={[cite({ title: long })]} />);
    expect(screen.getByRole("link").textContent).toBe("A".repeat(32) + "…");
  });

  it("renders a span (not a link) when document_id is null", () => {
    render(<CitationPills citations={[cite({ document_id: null, title: "No ID" })]} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("No ID")).toBeInTheDocument();
  });

  it("deduplicates citations with the same document_id", () => {
    render(
      <CitationPills
        citations={[
          cite({ document_id: "d1", title: "Doc One" }),
          cite({ document_id: "d1", title: "Doc One" }),
        ]}
      />,
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("shows all pills when there are 3 or fewer", () => {
    const citations = [
      cite({ document_id: "d1", title: "One" }),
      cite({ document_id: "d2", title: "Two" }),
      cite({ document_id: "d3", title: "Three" }),
    ];
    render(<CitationPills citations={citations} />);
    expect(screen.getAllByRole("link")).toHaveLength(3);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("collapses to 3 and shows +N more button when there are more than 3", () => {
    const citations = [
      cite({ document_id: "d1", title: "One" }),
      cite({ document_id: "d2", title: "Two" }),
      cite({ document_id: "d3", title: "Three" }),
      cite({ document_id: "d4", title: "Four" }),
      cite({ document_id: "d5", title: "Five" }),
    ];
    render(<CitationPills citations={citations} />);
    expect(screen.getAllByRole("link")).toHaveLength(3);
    expect(screen.getByRole("button", { name: "+2 more" })).toBeInTheDocument();
  });

  it("expands all pills when +N more is clicked", async () => {
    const user = userEvent.setup();
    const citations = [
      cite({ document_id: "d1", title: "One" }),
      cite({ document_id: "d2", title: "Two" }),
      cite({ document_id: "d3", title: "Three" }),
      cite({ document_id: "d4", title: "Four" }),
    ];
    render(<CitationPills citations={citations} />);
    await user.click(screen.getByRole("button", { name: "+1 more" }));
    expect(screen.getAllByRole("link")).toHaveLength(4);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd /home/ubuntu/Documents/personal/chatbot
npx vitest run components/chat/CitationPills.test.tsx
```

Expected: FAIL — `Cannot find module './CitationPills'`

- [ ] **Step 3: Implement CitationPills**

Create `components/chat/CitationPills.tsx`:

```tsx
"use client";
import { useState } from "react";
import Link from "next/link";
import type { Citation } from "@/lib/types";

const COLLAPSED_LIMIT = 3;

function toLabel(c: Citation): string {
  const raw = c.title ?? c.uri ?? "Source";
  return raw.length > 32 ? raw.slice(0, 32) + "…" : raw;
}

export function CitationPills({ citations }: { citations: Citation[] }) {
  const [expanded, setExpanded] = useState(false);

  const seen = new Set<string>();
  const deduped = citations.filter((c) => {
    if (!c.document_id) return true;
    if (seen.has(c.document_id)) return false;
    seen.add(c.document_id);
    return true;
  });

  const visible = expanded ? deduped : deduped.slice(0, COLLAPSED_LIMIT);
  const hiddenCount = deduped.length - COLLAPSED_LIMIT;

  return (
    <>
      {visible.map((c, i) => {
        const text = toLabel(c);
        const key = c.document_id ?? `citation-${i}`;
        if (c.document_id) {
          return (
            <Link
              key={key}
              href={`/documents/${c.document_id}`}
              className="max-w-[160px] truncate rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent hover:opacity-80"
            >
              {text}
            </Link>
          );
        }
        return (
          <span
            key={key}
            className="max-w-[160px] truncate rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent"
          >
            {text}
          </span>
        );
      })}
      {!expanded && hiddenCount > 0 && (
        <button
          onClick={() => setExpanded(true)}
          className="rounded-full bg-canvas px-2 py-0.5 text-xs font-medium text-muted hover:opacity-80"
        >
          +{hiddenCount} more
        </button>
      )}
    </>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run components/chat/CitationPills.test.tsx
```

Expected: All 9 tests PASS

- [ ] **Step 5: Commit**

```bash
git add components/chat/CitationPills.tsx components/chat/CitationPills.test.tsx
git commit -m "feat: add CitationPills component with collapse/expand and document navigation"
```

---

### Task 2: Wire CitationPills into MessageBubble and remove CitationChip

**Files:**
- Modify: `components/chat/MessageBubble.tsx`
- Modify: `components/chat/MessageBubble.test.tsx`
- Delete: `components/chat/CitationChip.tsx`

**Interfaces:**
- Consumes: `CitationPills({ citations: Citation[] })` from Task 1

- [ ] **Step 1: Update MessageBubble.test.tsx**

Replace the entire file content:

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MessageBubble } from "./MessageBubble";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

describe("MessageBubble", () => {
  it("renders an assistant answer with grounded badge and citation pill", () => {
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
    const link = screen.getByRole("link", { name: "Handbook" });
    expect(link).toHaveAttribute("href", "/documents/d1");
  });

  it("renders a user message", () => {
    render(<MessageBubble message={{ id: "u1", role: "user", content: "hello there" }} />);
    expect(screen.getByText("hello there")).toBeInTheDocument();
  });

  it("renders an error message", () => {
    render(<MessageBubble message={{ id: "e1", role: "error", content: "Something went wrong" }} />);
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run tests to verify MessageBubble test now fails on the old assertion**

```bash
npx vitest run components/chat/MessageBubble.test.tsx
```

Expected: FAIL — `Unable to find role="link"` (CitationChip still renders a number, not a link)

- [ ] **Step 3: Update MessageBubble.tsx**

Replace the file content:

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
            <CitationPills citations={message.citations} />
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run all tests to verify everything passes**

```bash
npx vitest run
```

Expected: All tests PASS

- [ ] **Step 5: Delete CitationChip**

```bash
rm /home/ubuntu/Documents/personal/chatbot/components/chat/CitationChip.tsx
```

- [ ] **Step 6: Confirm build is clean**

```bash
npx tsc --noEmit
```

Expected: No errors

- [ ] **Step 7: Commit**

```bash
git add components/chat/MessageBubble.tsx components/chat/MessageBubble.test.tsx
git rm components/chat/CitationChip.tsx
git commit -m "feat: replace CitationChip with CitationPills in MessageBubble"
```
