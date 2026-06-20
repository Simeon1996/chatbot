"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";

export function useChunks(documentId: string) {
  return useQuery({
    queryKey: qk.chunks(documentId),
    queryFn: () => api.listChunks(documentId),
    enabled: !!documentId,
  });
}
