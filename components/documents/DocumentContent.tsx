import { Card, CardBody } from "@/components/ui/Card";
import type { ChunkRecord } from "@/lib/types";

function stringMetadata(metadata: Record<string, unknown>, key: string): string | null {
  const value = metadata[key];
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function rawObjectUri(metadata: Record<string, unknown>): string | null {
  const rawObject = metadata.raw_object;
  if (!rawObject || typeof rawObject !== "object" || Array.isArray(rawObject)) {
    return null;
  }
  const uri = (rawObject as Record<string, unknown>).uri;
  return typeof uri === "string" && uri.trim().length > 0 ? uri : null;
}

export function DocumentContent({ chunks }: { chunks: ChunkRecord[] }) {
  const orderedChunks = [...chunks].sort((a, b) => a.chunk_index - b.chunk_index);
  const firstChunk = orderedChunks[0];
  const title = stringMetadata(firstChunk.metadata, "title") ?? "Document content";
  const uri = stringMetadata(firstChunk.metadata, "uri");
  const mimeType = stringMetadata(firstChunk.metadata, "mime_type");
  const storedObjectUri = rawObjectUri(firstChunk.metadata);
  const content = orderedChunks
    .map((chunk) => chunk.text.trim())
    .filter(Boolean)
    .join("\n\n");

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-sm font-semibold">Parsed content</h2>
        <p className="mt-1 text-xs text-muted">
          Raw MinIO content was unavailable, so this is reconstructed from parsed chunks.
        </p>
      </div>
      <Card>
        <CardBody className="space-y-4">
          <div className="border-b border-line pb-4">
            <h3 className="text-base font-semibold text-ink">{title}</h3>
            {uri && <p className="mt-1 break-all font-mono text-xs text-muted">{uri}</p>}
            <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted">
              {mimeType && (
                <span className="rounded-pill bg-canvas px-2 py-1">{mimeType}</span>
              )}
              {storedObjectUri && (
                <span className="rounded-pill bg-good-soft px-2 py-1 text-good">
                  Raw object metadata present
                </span>
              )}
            </div>
            {storedObjectUri && (
              <p className="mt-2 break-all font-mono text-xs text-muted">{storedObjectUri}</p>
            )}
          </div>
          <article className="whitespace-pre-wrap text-sm leading-7 text-ink">
            {content || "This document has no parsed text content."}
          </article>
        </CardBody>
      </Card>
    </section>
  );
}
