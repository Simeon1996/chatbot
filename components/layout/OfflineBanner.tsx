"use client";
import { AlertTriangle } from "lucide-react";
import { useHealth } from "@/hooks/useHealth";

export function OfflineBanner() {
  const { isError } = useHealth();
  if (!isError) return null;
  return (
    <div className="flex items-center gap-2 bg-bad-soft px-8 py-2 text-sm text-bad">
      <AlertTriangle className="h-4 w-4" />
      Can&apos;t reach the backend. Check that the API is running and BACKEND_URL is correct.
    </div>
  );
}
