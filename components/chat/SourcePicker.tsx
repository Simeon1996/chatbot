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
