"use client";
import { useEffect, useMemo, useState } from "react";
import { MarkdownContent } from "@/components/chat/MarkdownContent";
import {
  extractDocText,
  formatJson,
  parseDocxText,
  sanitizeHtml,
} from "@/lib/document-readers";

function ReaderError({ message }: { message: string }) {
  return (
    <div className="rounded-control border border-line bg-canvas p-4 text-sm text-muted">
      {message}
    </div>
  );
}

function TextFrame({ text, monospace = false }: { text: string; monospace?: boolean }) {
  return (
    <pre
      className={
        monospace
          ? "max-h-[70vh] overflow-auto whitespace-pre-wrap rounded-control bg-canvas p-4 font-mono text-xs leading-relaxed text-ink"
          : "max-h-[70vh] overflow-auto whitespace-pre-wrap rounded-control bg-canvas p-4 text-sm leading-7 text-ink"
      }
    >
      {text}
    </pre>
  );
}

export function TextDocumentReader({ blob }: { blob: Blob }) {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    blob.text().then((value) => {
      if (!cancelled) setText(value);
    });
    return () => {
      cancelled = true;
    };
  }, [blob]);

  return <TextFrame text={text ?? "Loading document text..."} />;
}

export function MarkdownDocumentReader({ blob }: { blob: Blob }) {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    blob.text().then((value) => {
      if (!cancelled) setText(value);
    });
    return () => {
      cancelled = true;
    };
  }, [blob]);

  if (text === null) {
    return <div className="h-96 rounded-control bg-canvas" />;
  }

  return (
    <article className="max-h-[70vh] overflow-auto rounded-control bg-canvas p-5 text-sm leading-7 text-ink">
      <MarkdownContent content={text} />
    </article>
  );
}

export function JsonDocumentReader({ blob }: { blob: Blob }) {
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    blob.text().then((value) => {
      if (cancelled) return;
      try {
        setText(formatJson(value));
        setError(null);
      } catch {
        setText(value);
        setError("JSON could not be parsed, showing the raw file.");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [blob]);

  return (
    <div className="space-y-2">
      {error && <ReaderError message={error} />}
      <TextFrame text={text ?? "Loading JSON..."} monospace />
    </div>
  );
}

export function HtmlDocumentReader({ blob }: { blob: Blob }) {
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    blob.text().then((value) => {
      if (!cancelled) setHtml(sanitizeHtml(value));
    });
    return () => {
      cancelled = true;
    };
  }, [blob]);

  if (!html) return <div className="h-96 rounded-control bg-canvas" />;

  return (
    <iframe
      sandbox=""
      srcDoc={html}
      title="HTML document"
      className="h-[70vh] w-full rounded-control border border-line bg-white"
    />
  );
}

export function DocxDocumentReader({ blob }: { blob: Blob }) {
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    blob.arrayBuffer()
      .then(parseDocxText)
      .then((value) => {
        if (!cancelled) {
          setText(value || "This DOCX file has no readable text.");
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "DOCX could not be read.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [blob]);

  if (error) return <ReaderError message={error} />;
  return <TextFrame text={text ?? "Reading DOCX..."} />;
}

export function DocDocumentReader({ blob }: { blob: Blob }) {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    blob.arrayBuffer().then((buffer) => {
      if (!cancelled) {
        setText(extractDocText(buffer) || "This DOC file has no readable text.");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [blob]);

  return <TextFrame text={text ?? "Reading DOC..."} />;
}

export function ImageDocumentReader({ objectUrl, title }: { objectUrl: string | null; title: string }) {
  if (!objectUrl) return <div className="h-96 rounded-control bg-canvas" />;
  return (
    <img
      src={objectUrl}
      alt={title}
      className="max-h-[70vh] w-full rounded-control object-contain"
    />
  );
}

export function EmbedDocumentReader({ objectUrl, title }: { objectUrl: string | null; title: string }) {
  const src = useMemo(() => objectUrl, [objectUrl]);
  if (!src) return <div className="h-96 rounded-control bg-canvas" />;
  return (
    <iframe
      src={src}
      title={title}
      className="h-[70vh] w-full rounded-control border border-line bg-canvas"
    />
  );
}
