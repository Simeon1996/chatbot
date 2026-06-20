"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";
import { isTerminalStatus } from "@/lib/types";

export function useSyncJob(jobId: string | null) {
  return useQuery({
    queryKey: jobId ? qk.syncJob(jobId) : ["sync-jobs", "none"],
    queryFn: () => api.getSyncJob(jobId as string),
    enabled: !!jobId,
    refetchInterval: (query) => (isTerminalStatus(query.state.data?.status) ? false : 1500),
  });
}
