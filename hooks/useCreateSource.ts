"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";
import type { CreateSourceInput } from "@/lib/types";

export function useCreateSource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSourceInput) => api.createSource(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.sources }),
  });
}
