"use client";
import { use } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { ChunkCard } from "@/components/documents/ChunkCard";
import { useChunks } from "@/hooks/useChunks";
import { errorMessage } from "@/lib/errors";

export default function DocumentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: chunks, isLoading, isError, error, refetch } = useChunks(id);

  return (
    <>
      <TopBar title="Document" />
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mx-auto max-w-3xl space-y-3">
          {isLoading && [0, 1, 2].map((i) => <Skeleton key={i} className="h-24" />)}
          {isError && (
            <EmptyState
              title="Couldn't load chunks"
              description={errorMessage(error)}
              action={<Button variant="outline" onClick={() => refetch()}>Retry</Button>}
            />
          )}
          {chunks && chunks.length === 0 && <EmptyState title="No chunks for this document" />}
          {chunks && (
            <>
              <div className="text-xs font-medium text-muted">Chunks · {chunks.length}</div>
              {chunks.map((c) => <ChunkCard key={c.id} chunk={c} />)}
            </>
          )}
        </div>
      </div>
    </>
  );
}
