// lib/demo/seed.test.ts
import { describe, it, expect } from "vitest";
import { buildSeedState, chunkText, makeDiscoveredDocument } from "./seed";
import { DEMO_STATE_VERSION } from "./config";

describe("demo seed", () => {
  it("builds a coherent, referentially-valid seed", () => {
    const s = buildSeedState();
    expect(s.version).toBe(DEMO_STATE_VERSION);
    expect(s.sources.length).toBeGreaterThanOrEqual(3);
    expect(s.documents.length).toBeGreaterThanOrEqual(5);

    const sourceIds = new Set(s.sources.map((x) => x.id));
    const docIds = new Set(s.documents.map((x) => x.id));

    for (const d of s.documents) {
      expect(sourceIds.has(d.source_id)).toBe(true);
      expect(String(d.metadata.full_text ?? "").length).toBeGreaterThan(0);
    }
    for (const c of s.chunks) {
      expect(docIds.has(c.document_id)).toBe(true);
      expect(c.text.length).toBeGreaterThan(0);
    }
    // at least one seeded conversation so the rail is not empty
    expect(s.conversations.length).toBeGreaterThanOrEqual(1);
    expect(s.conversations[0].messages.length).toBeGreaterThanOrEqual(2);
  });

  it("chunks text on blank lines", () => {
    expect(chunkText("para one\n\npara two")).toEqual(["para one", "para two"]);
    expect(chunkText("solo")).toEqual(["solo"]);
  });

  it("makes a discovered document tied to its source", () => {
    const { document, chunks } = makeDiscoveredDocument("src-x", 7);
    expect(document.source_id).toBe("src-x");
    expect(document.title).toContain("7");
    expect(chunks.every((c) => c.document_id === document.id)).toBe(true);
  });
});
