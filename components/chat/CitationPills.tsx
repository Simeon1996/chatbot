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

  const overflowCount = deduped.length - COLLAPSED_LIMIT;

  return (
    <>
      {deduped.map((c, i) => {
        if (!expanded && i >= COLLAPSED_LIMIT) return null;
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
      {!expanded && overflowCount > 0 && (
        <button
          onClick={() => setExpanded(true)}
          className="rounded-full bg-canvas px-2 py-0.5 text-xs font-medium text-muted hover:opacity-80"
        >
          +{overflowCount} more
        </button>
      )}
    </>
  );
}
