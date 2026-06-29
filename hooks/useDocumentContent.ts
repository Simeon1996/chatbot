"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";

export function useDocumentContent(documentId: string) {
  return useQuery({
    queryKey: qk.documentContent(documentId),
    queryFn: () => api.getDocumentContent(documentId),
    enabled: !!documentId,
    retry: false,
  });
}
