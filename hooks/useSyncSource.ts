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
