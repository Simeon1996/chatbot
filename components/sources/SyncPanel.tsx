"use client";
import { useEffect } from "react";
import { RefreshCw } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useSyncSource } from "@/hooks/useSyncSource";
import { useSyncJob } from "@/hooks/useSyncJob";
import { useLastSyncJob } from "@/hooks/useLastSyncJob";
import { qk } from "@/lib/query-keys";
import type { SyncJobStatus } from "@/lib/types";

const tone: Record<SyncJobStatus, "neutral" | "accent" | "good" | "warn" | "bad"> = {
  pending: "neutral",
  running: "accent",
  success: "good",
  partial_success: "warn",
  failed: "bad",
  cancelled: "neutral",
};

export function SyncPanel({ sourceId }: { sourceId: string }) {
  const sync = useSyncSource(sourceId);
  const { jobId, setJobId } = useLastSyncJob(sourceId);
  const { data: job } = useSyncJob(jobId);

  const qc = useQueryClient();
  useEffect(() => {
    if (job && (job.status === "success" || job.status === "partial_success")) {
      qc.invalidateQueries({ queryKey: qk.documents(sourceId) });
    }
  }, [job?.status, sourceId, qc]);

  async function run() {
    try {
      const result = await sync.mutateAsync();
      setJobId(result.sync_job_id);
    } catch {
      // failure surfaced via sync.isError below
    }
  }

  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <span className="text-sm font-semibold">Sync</span>
        <Button onClick={run} loading={sync.isPending}>
          <RefreshCw className="h-4 w-4" /> Sync now
        </Button>
      </CardHeader>
      <CardBody>
        {sync.isError && (
          <p className="mb-3 text-sm text-bad">{(sync.error as Error)?.message ?? "Sync failed."}</p>
        )}
        {!job && <p className="text-sm text-muted">No sync run in this session yet.</p>}
        {job && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-muted">Latest job</span>
              <Badge tone={tone[job.status]}>{job.status}</Badge>
              <span className="font-mono text-xs text-muted">{job.id}</span>
            </div>
            {Object.keys(job.stats).length > 0 && (
              <pre className="overflow-x-auto rounded-control bg-canvas p-3 font-mono text-xs">
                {JSON.stringify(job.stats, null, 2)}
              </pre>
            )}
            {job.errors.length > 0 && (
              <pre className="overflow-x-auto rounded-control bg-bad-soft p-3 font-mono text-xs text-bad">
                {JSON.stringify(job.errors, null, 2)}
              </pre>
            )}
          </div>
        )}
      </CardBody>
    </Card>
  );
}
