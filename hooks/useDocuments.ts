"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";

export function useDocuments(sourceId: string) {
  return useQuery({
    queryKey: qk.documents(sourceId),
    queryFn: () => api.listDocuments(sourceId),
    enabled: !!sourceId,
  });
}
