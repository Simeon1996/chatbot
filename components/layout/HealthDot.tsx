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
