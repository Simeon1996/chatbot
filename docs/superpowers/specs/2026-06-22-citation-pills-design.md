# Citation Pills Redesign

**Date:** 2026-06-22  
**Status:** Approved

## Problem

Chat citations currently render as numbered chips (1, 2, 3…) that open a tooltip on click. This hides the document identity behind a number and requires an extra interaction to reveal it. There is no navigation to the actual document.

## Goal

Show document titles as clickable pills below each assistant message. Clicking navigates to `/documents/[id]`. Collapse to 3 pills by default when there are more.

## Component

Replace `CitationChip` with `CitationPills` in `components/chat/`.

### Props

```ts
interface CitationPillsProps {
  citations: Citation[]; // from lib/types.ts
}
```

### Deduplication

Before rendering, deduplicate citations by `document_id`. Citations without a `document_id` are kept but rendered as non-navigable spans.

### Collapsed / expanded states

- **≤3 citations:** Render all, no toggle.
- **>3 citations:** Render first 3 + a `+N more` muted pill. Clicking `+N more` expands all remaining pills inline. Expand is one-way (no re-collapse needed).

### Each pill

- Label: `citation.title ?? citation.uri ?? "Source"`, truncated to ~32 chars with `text-ellipsis overflow-hidden`.
- If `document_id` is present: render as `<Link href="/documents/[document_id]">` (Next.js Link).
- If no `document_id`: render as a non-interactive `<span>`.
- Styling: same tokens as current chips — `rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent`, with `hover:opacity-80` on the link variant.

### Layout

Same `flex flex-wrap items-center gap-2` row as today. Grounded/ungrounded badge renders first, pills follow.

## Files changed

| File | Change |
|------|--------|
| `components/chat/CitationPills.tsx` | New component |
| `components/chat/CitationChip.tsx` | Delete |
| `components/chat/MessageBubble.tsx` | Swap `CitationChip` → `CitationPills` |
