"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";

export function useSource(id: string) {
  return useQuery({ queryKey: qk.source(id), queryFn: () => api.getSource(id) });
}
