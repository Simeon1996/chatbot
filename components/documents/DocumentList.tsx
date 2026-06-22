import Link from "next/link";
import { Card, CardBody } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import type { DocumentRecord } from "@/lib/types";

export function DocumentList({ documents }: { documents: DocumentRecord[] }) {
  if (documents.length === 0) {
    return <EmptyState title="No documents synced yet" description="Run a sync to ingest documents from this source." />;
  }
  return (
    <div className="space-y-2">
      {documents.map((d) => (
        <Link key={d.id} href={`/documents/${d.id}`} className="block">
          <Card className="transition hover:shadow-soft">
            <CardBody className="flex items-center justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{d.title || d.uri}</p>
                <p className="truncate font-mono text-xs text-muted">{d.uri}</p>
              </div>
              <span className="shrink-0 text-xs text-muted">{d.mime_type ?? "—"}</span>
            </CardBody>
          </Card>
        </Link>
      ))}
    </div>
  );
}
