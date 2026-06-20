"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";

export function useSources() {
  return useQuery({ queryKey: qk.sources, queryFn: api.listSources });
}
