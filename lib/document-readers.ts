export type DocumentReaderKind =
  | "doc"
  | "docx"
  | "embed"
  | "html"
  | "image"
  | "json"
  | "markdown"
  | "text";

function extension(filename: string | null): string {
  return filename?.toLowerCase().split(".").pop() ?? "";
}

export function detectDocumentReader(contentType: string, filename: string | null): DocumentReaderKind {
  const type = contentType.split(";")[0].trim().toLowerCase();
  const ext = extension(filename);

  if (type.startsWith("image/")) return "image";
  if (type === "text/html" || type === "application/xhtml+xml" || ["html", "htm"].includes(ext)) {
    return "html";
  }
  if (type === "application/json" || type.endsWith("+json") || ext === "json") return "json";
  if (type === "text/markdown" || type === "text/x-markdown" || ["md", "markdown"].includes(ext)) {
    return "markdown";
  }
  if (
    type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    ext === "docx"
  ) {
    return "docx";
  }
  if (type === "application/msword" || ext === "doc") return "doc";
  if (
    type.startsWith("text/") ||
    ["application/xml", "application/yaml", "application/x-yaml"].includes(type) ||
    ["csv", "log", "txt", "xml", "yaml", "yml"].includes(ext)
  ) {
    return "text";
  }
  return "embed";
}

export function formatJson(text: string): string {
  return JSON.stringify(sortJsonValue(JSON.parse(text)), null, 2);
}

export function sanitizeHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script, iframe, object, embed").forEach((node) => node.remove());
  doc.querySelectorAll("*").forEach((element) => {
    for (const attr of Array.from(element.attributes)) {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim().toLowerCase();
      if (name.startsWith("on") || name === "srcdoc" || value.startsWith("javascript:")) {
        element.removeAttribute(attr.name);
      }
    }
  });

  const title = doc.querySelector("title")?.textContent ?? "Document";
  return [
    "<!doctype html>",
    "<html>",
    "<head>",
    `<title>${escapeHtml(title)}</title>`,
    '<base target="_blank" rel="noreferrer">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    "<style>body{font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,sans-serif;line-height:1.6;color:#19181a;padding:24px;max-width:920px;margin:0 auto;}img{max-width:100%;height:auto;}pre{white-space:pre-wrap;overflow:auto;}table{border-collapse:collapse;max-width:100%;}td,th{border:1px solid #e9e8e4;padding:6px 8px;}</style>",
    "</head>",
    `<body>${doc.body.innerHTML}</body>`,
    "</html>",
  ].join("");
}

export async function parseDocxText(buffer: ArrayBuffer): Promise<string> {
  const documentXml = await readZipTextFile(buffer, "word/document.xml");
  if (!documentXml) {
    throw new Error("DOCX document.xml was not found");
  }
  return docxXmlToText(documentXml);
}

export function extractDocText(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const ascii = extractPrintableRuns(bytes, 1);
  const utf16 = extractPrintableRuns(bytes, 2);
  return [...utf16, ...ascii]
    .filter((line, index, all) => line.length >= 5 && all.indexOf(line) === index)
    .join("\n")
    .trim();
}

function extractPrintableRuns(bytes: Uint8Array, stride: 1 | 2): string[] {
  const lines: string[] = [];
  let run = "";
  for (let i = 0; i < bytes.length; i += stride) {
    const code = stride === 1 ? bytes[i] : bytes[i] | (bytes[i + 1] << 8);
    const char = code === 9 || code === 10 || code === 13 || (code >= 32 && code <= 126)
      ? String.fromCharCode(code)
      : "";
    if (char) {
      run += char;
      continue;
    }
    if (run.trim().length >= 5) lines.push(cleanExtractedText(run));
    run = "";
  }
  if (run.trim().length >= 5) lines.push(cleanExtractedText(run));
  return lines;
}

function cleanExtractedText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function docxXmlToText(xml: string): string {
  return xml
    .split(/<\/w:p>/)
    .map((paragraph) => {
      const text = Array.from(paragraph.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g))
        .map((match) => decodeXml(match[1]))
        .join("");
      return text.trim();
    })
    .filter(Boolean)
    .join("\n\n");
}

async function readZipTextFile(buffer: ArrayBuffer, filename: string): Promise<string | null> {
  const entry = findZipEntry(buffer, filename);
  if (!entry) return null;
  const data = new Uint8Array(buffer, entry.dataOffset, entry.compressedSize);
  const bytes = await decompressZipEntry(data, entry.compressionMethod);
  return new TextDecoder("utf-8").decode(bytes);
}

function findZipEntry(buffer: ArrayBuffer, filename: string) {
  const view = new DataView(buffer);
  const eocdOffset = findEndOfCentralDirectory(view);
  if (eocdOffset < 0) return null;

  const entryCount = view.getUint16(eocdOffset + 10, true);
  let offset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder("utf-8");

  for (let i = 0; i < entryCount; i += 1) {
    if (view.getUint32(offset, true) !== 0x02014b50) return null;
    const compressionMethod = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localHeaderOffset = view.getUint32(offset + 42, true);
    const name = decoder.decode(new Uint8Array(buffer, offset + 46, nameLength));

    if (name === filename) {
      const localNameLength = view.getUint16(localHeaderOffset + 26, true);
      const localExtraLength = view.getUint16(localHeaderOffset + 28, true);
      return {
        compressedSize,
        compressionMethod,
        dataOffset: localHeaderOffset + 30 + localNameLength + localExtraLength,
      };
    }

    offset += 46 + nameLength + extraLength + commentLength;
  }

  return null;
}

function findEndOfCentralDirectory(view: DataView): number {
  for (let i = view.byteLength - 22; i >= 0; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) return i;
  }
  return -1;
}

async function decompressZipEntry(data: Uint8Array, compressionMethod: number): Promise<Uint8Array> {
  if (compressionMethod === 0) return data;
  if (compressionMethod !== 8) {
    throw new Error(`Unsupported DOCX compression method: ${compressionMethod}`);
  }
  if (!("DecompressionStream" in globalThis)) {
    throw new Error("DOCX decompression is not supported by this browser");
  }
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  const stream = new Blob([copy.buffer]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function sortJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJsonValue);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => [key, sortJsonValue(item)]),
  );
}

function decodeXml(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
