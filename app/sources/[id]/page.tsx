"use client";
import { use } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { SyncPanel } from "@/components/sources/SyncPanel";
import { DocumentList } from "@/components/documents/DocumentList";
import { useSource } from "@/hooks/useSource";
import { useDocuments } from "@/hooks/useDocuments";
import { errorMessage } from "@/lib/errors";

export default function SourceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: source, isLoading, isError, error, refetch } = useSource(id);
  const { data: documents = [] } = useDocuments(id);

  return (
    <>
      <TopBar title={source?.name ?? "Source"} />
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mx-auto max-w-4xl">
          {isLoading && <Skeleton className="h-40" />}
          {isError && (
            <EmptyState
              title="Couldn't load source"
              description={errorMessage(error)}
              action={<Button variant="outline" onClick={() => refetch()}>Retry</Button>}
            />
          )}
          {source && (
            <div className="space-y-6">
              <Card>
                <CardHeader className="flex items-center gap-2">
                  <span className="text-sm font-semibold">Configuration</span>
                  <Badge tone="accent">{source.source_type}</Badge>
                  {source.sync_policy && <Badge tone="neutral">{source.sync_policy.mode}</Badge>}
                </CardHeader>
                <CardBody>
                  <pre className="overflow-x-auto rounded-control bg-canvas p-3 font-mono text-xs">
                    {JSON.stringify(source.config, null, 2)}
                  </pre>
                </CardBody>
              </Card>

              <SyncPanel sourceId={id} />

              <div>
                <h2 className="mb-3 text-sm font-semibold">Documents</h2>
                <DocumentList documents={documents} />
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
