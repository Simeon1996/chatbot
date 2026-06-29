import { describe, expect, it } from "vitest";
import {
  detectDocumentReader,
  extractDocText,
  formatJson,
  parseDocxText,
  sanitizeHtml,
} from "./document-readers";

describe("document readers", () => {
  it("detects reader kind from content type and filename", () => {
    expect(detectDocumentReader("text/html", "page.html")).toBe("html");
    expect(detectDocumentReader("application/json", "data.json")).toBe("json");
    expect(
      detectDocumentReader(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "report.docx",
      ),
    ).toBe("docx");
    expect(detectDocumentReader("application/msword", "old.doc")).toBe("doc");
    expect(detectDocumentReader("text/markdown", "notes.md")).toBe("markdown");
    expect(detectDocumentReader("application/octet-stream", "readme.markdown")).toBe("markdown");
    expect(detectDocumentReader("application/pdf", "file.pdf")).toBe("embed");
  });

  it("formats JSON", () => {
    expect(formatJson('{"b":1,"a":{"c":2}}')).toBe('{\n  "a": {\n    "c": 2\n  },\n  "b": 1\n}');
  });

  it("sanitizes HTML before rendering it in the reader iframe", () => {
    const html = sanitizeHtml(
      '<h1 onclick="alert(1)">Hello</h1><script>alert(1)</script><a href="javascript:alert(1)">bad</a>',
    );

    expect(html).toContain("<h1>Hello</h1>");
    expect(html).not.toContain("<script");
    expect(html).not.toContain("onclick");
    expect(html).not.toContain("javascript:");
  });

  it("extracts DOCX paragraph text from document.xml", async () => {
    const xml = [
      "<w:document>",
      "<w:body>",
      "<w:p><w:r><w:t>Hello</w:t></w:r><w:r><w:t> world</w:t></w:r></w:p>",
      "<w:p><w:r><w:t>Second paragraph</w:t></w:r></w:p>",
      "</w:body>",
      "</w:document>",
    ].join("");

    await expect(parseDocxText(zipWithStoredFile("word/document.xml", xml))).resolves.toBe(
      "Hello world\n\nSecond paragraph",
    );
  });

  it("extracts best-effort text from legacy DOC bytes", () => {
    const bytes = new Uint8Array([
      0,
      1,
      2,
      ..."Quarterly report".split("").map((char) => char.charCodeAt(0)),
      0,
      3,
    ]);

    expect(extractDocText(bytes.buffer)).toContain("Quarterly report");
  });
});

function zipWithStoredFile(filename: string, content: string): ArrayBuffer {
  const encoder = new TextEncoder();
  const name = encoder.encode(filename);
  const data = encoder.encode(content);
  const localHeaderSize = 30 + name.length;
  const centralHeaderSize = 46 + name.length;
  const size = localHeaderSize + data.length + centralHeaderSize + 22;
  const buffer = new ArrayBuffer(size);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  let offset = 0;

  view.setUint32(offset, 0x04034b50, true);
  view.setUint16(offset + 4, 20, true);
  view.setUint16(offset + 8, 0, true);
  view.setUint32(offset + 18, data.length, true);
  view.setUint32(offset + 22, data.length, true);
  view.setUint16(offset + 26, name.length, true);
  bytes.set(name, offset + 30);
  offset += localHeaderSize;
  bytes.set(data, offset);
  offset += data.length;

  const centralOffset = offset;
  view.setUint32(offset, 0x02014b50, true);
  view.setUint16(offset + 4, 20, true);
  view.setUint16(offset + 6, 20, true);
  view.setUint16(offset + 10, 0, true);
  view.setUint32(offset + 20, data.length, true);
  view.setUint32(offset + 24, data.length, true);
  view.setUint16(offset + 28, name.length, true);
  view.setUint32(offset + 42, 0, true);
  bytes.set(name, offset + 46);
  offset += centralHeaderSize;

  view.setUint32(offset, 0x06054b50, true);
  view.setUint16(offset + 10, 1, true);
  view.setUint16(offset + 12, centralHeaderSize, true);
  view.setUint32(offset + 16, centralOffset, true);

  return buffer;
}
