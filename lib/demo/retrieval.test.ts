import { describe, it, expect } from "vitest";
import { retrieve } from "./retrieval";
import { buildSeedState } from "./seed";

const seed = buildSeedState();

describe("retrieve", () => {
  it("returns grounded answer with citations for an on-topic question", () => {
    const r = retrieve("How do I reset my password?", seed.chunks, seed.documents, []);
    expect(r.grounded).toBe(true);
    expect(r.citations.length).toBeGreaterThan(0);
    expect(r.citations[0].document_id).toBe("doc-reset-password");
    expect(r.answer.toLowerCase()).toContain("reset");
  });

  it("returns grounded=false with no citations for an off-topic question", () => {
    const r = retrieve("what is the weather on mars", seed.chunks, seed.documents, []);
    expect(r.grounded).toBe(false);
    expect(r.citations).toEqual([]);
  });

  it("scopes retrieval to the selected sources", () => {
    // password/reset live only in src-help, which is excluded -> no match
    const out = retrieve("password reset", seed.chunks, seed.documents, ["src-wiki"]);
    expect(out.grounded).toBe(false);
    expect(out.citations).toEqual([]);

    // a wiki-only query DOES return a wiki result when src-wiki is in scope
    const hit = retrieve("architecture connectors", seed.chunks, seed.documents, ["src-wiki"]);
    expect(hit.grounded).toBe(true);
    expect(hit.citations.length).toBeGreaterThan(0);
    expect(hit.citations.every((c) => c.source_id === "src-wiki")).toBe(true);
  });

  it("is deterministic", () => {
    const a = retrieve("how do api keys work", seed.chunks, seed.documents, []);
    const b = retrieve("how do api keys work", seed.chunks, seed.documents, []);
    expect(a).toEqual(b);
  });
});
