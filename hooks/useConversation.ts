"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";

export function useConversation(id: string | null) {
  return useQuery({
    queryKey: id ? qk.conversation(id) : ["conversations", "none"],
    queryFn: () => api.getConversation(id as string),
    enabled: !!id,
  });
}
