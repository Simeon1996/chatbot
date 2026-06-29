"use client";
import { useEffect, useMemo, useState } from "react";
import { Card, CardBody } from "@/components/ui/Card";
import {
  DocDocumentReader,
  DocxDocumentReader,
  EmbedDocumentReader,
  HtmlDocumentReader,
  ImageDocumentReader,
  JsonDocumentReader,
  MarkdownDocumentReader,
  TextDocumentReader,
} from "./DocumentReaders";
import { detectDocumentReader } from "@/lib/document-readers";
import type { DocumentContentBlob } from "@/lib/types";

export function RawDocumentContent({
  content,
  contentUrl,
}: {
  content: DocumentContentBlob;
  contentUrl?: string;
}) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const contentType = content.contentType.split(";")[0].trim() || "application/octet-stream";
  const title = content.filename ?? "Raw document";
  const reader = detectDocumentReader(contentType, content.filename);

  useEffect(() => {
    const url = URL.createObjectURL(content.blob);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [content.blob]);

  const viewer = useMemo(() => {
    switch (reader) {
      case "doc":
        return <DocDocumentReader blob={content.blob} />;
      case "docx":
        return <DocxDocumentReader blob={content.blob} />;
      case "html":
        return <HtmlDocumentReader blob={content.blob} />;
      case "image":
        return <ImageDocumentReader objectUrl={objectUrl} title={title} />;
      case "json":
        return <JsonDocumentReader blob={content.blob} />;
      case "markdown":
        return <MarkdownDocumentReader blob={content.blob} />;
      case "text":
        return <TextDocumentReader blob={content.blob} />;
      default:
        return <EmbedDocumentReader objectUrl={objectUrl} title={title} />;
    }
  }, [content.blob, objectUrl, reader, title]);

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-sm font-semibold">Document</h2>
        <p className="mt-1 text-xs text-muted">Loaded from the raw object stored in MinIO.</p>
      </div>
      <Card>
        <CardBody className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-ink">{title}</h3>
              <p className="mt-1 font-mono text-xs text-muted">{contentType}</p>
            </div>
            {objectUrl && (
              <a
                href={contentUrl ?? objectUrl ?? undefined}
                target="_blank"
                rel="noreferrer"
                className="rounded-control border border-line px-3 py-1.5 text-xs font-medium text-ink hover:bg-canvas"
              >
                Open
              </a>
            )}
          </div>
          {viewer}
        </CardBody>
      </Card>
    </section>
  );
}
