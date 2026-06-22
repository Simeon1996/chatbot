"use client";
import { useHealth } from "@/hooks/useHealth";
import { cn } from "@/lib/cn";

export function HealthDot({ compact = false }: { compact?: boolean }) {
  const { data, isError, isLoading } = useHealth();
  const ok = !!data && !isError;
  const label = isLoading ? "Checking…" : ok ? "Connected" : "Offline";

  if (compact) {
    return (
      <span
        title={label}
        aria-label={label}
        className={cn(
          "h-2 w-2 rounded-full",
          isLoading ? "bg-line" : ok ? "bg-good" : "bg-bad",
        )}
      />
    );
  }

  return (
    <span className="inline-flex items-center gap-2 text-xs text-muted">
      <span
        className={cn(
          "h-2 w-2 rounded-full",
          isLoading ? "bg-line" : ok ? "bg-good" : "bg-bad",
        )}
      />
      {label}
    </span>
  );
}
