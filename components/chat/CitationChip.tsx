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
