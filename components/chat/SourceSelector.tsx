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
