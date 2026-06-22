"use client";
import { useState } from "react";
import { Database, Plus } from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { SourceCard } from "@/components/sources/SourceCard";
import { CreateSourceDialog } from "@/components/sources/CreateSourceDialog";
import { useSources } from "@/hooks/useSources";
import { errorMessage } from "@/lib/errors";

export default function SourcesPage() {
  const { data: sources, isLoading, isError, error, refetch } = useSources();
  const [open, setOpen] = useState(false);

  return (
    <>
      <TopBar title="Sources" />
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Your sources</h2>
              <p className="text-xs text-muted">Connectors that ingest and index documents for retrieval.</p>
            </div>
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" /> New source
            </Button>
          </div>

          {isLoading && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => <Skeleton key={i} className="h-32" />)}
            </div>
          )}

          {isError && (
            <EmptyState
              title="Couldn't load sources"
              description={errorMessage(error)}
              action={<Button variant="outline" onClick={() => refetch()}>Retry</Button>}
            />
          )}

          {sources && sources.length === 0 && (
            <EmptyState
              icon={<Database className="h-6 w-6" />}
              title="No sources yet"
              description="Add a source to ingest and index documents for retrieval."
              action={<Button onClick={() => setOpen(true)}>New source</Button>}
            />
          )}

          {sources && sources.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sources.map((s) => <SourceCard key={s.id} source={s} />)}
            </div>
          )}
        </div>
      </div>
      <CreateSourceDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
