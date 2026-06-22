"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";

export function useConversations() {
  return useQuery({ queryKey: qk.conversations, queryFn: api.listConversations });
}
