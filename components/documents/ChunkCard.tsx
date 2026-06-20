import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { ChunkRecord } from "@/lib/types";

export function ChunkCard({ chunk }: { chunk: ChunkRecord }) {
  return (
    <Card>
      <CardBody className="space-y-2">
        <Badge tone="neutral">#{chunk.chunk_index}</Badge>
        <p className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-ink">{chunk.text}</p>
        {Object.keys(chunk.metadata).length > 0 && (
          <pre className="overflow-x-auto rounded-control bg-canvas p-2 font-mono text-[11px] text-muted">
            {JSON.stringify(chunk.metadata, null, 2)}
          </pre>
        )}
      </CardBody>
    </Card>
  );
}
