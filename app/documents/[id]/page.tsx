"use client";
import { use } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { RawDocumentContent } from "@/components/documents/RawDocumentContent";
import { useDocumentContent } from "@/hooks/useDocumentContent";
import { errorMessage } from "@/lib/errors";
import { IS_DEMO } from "@/lib/demo/config";

export default function DocumentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const rawContent = useDocumentContent(id);

  return (
    <>
      <TopBar title="Document" />
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mx-auto max-w-4xl space-y-6">
          {rawContent.isLoading && <Skeleton className="h-96" />}
          {rawContent.data && (
            <RawDocumentContent
              content={rawContent.data}
              contentUrl={IS_DEMO ? undefined : `/documents/${encodeURIComponent(id)}/content`}
            />
          )}
          {rawContent.isError && (
            <EmptyState
              title="Raw document unavailable"
              description={errorMessage(rawContent.error)}
            />
          )}
        </div>
      </div>
    </>
  );
}
