// lib/demo/store.test.ts
import { describe, it, expect, beforeEach } from "vitest";
import { getState, update, resetDemo, resetCache } from "./store";
import { DEMO_STORAGE_KEY } from "./config";

describe("demo store", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetCache();
  });

  it("seeds on first load and writes to localStorage", () => {
    const s = getState();
    expect(s.sources.length).toBeGreaterThan(0);
    expect(window.localStorage.getItem(DEMO_STORAGE_KEY)).not.toBeNull();
  });

  it("persists mutations to localStorage", () => {
    update((s) => {
      s.sources[0].name = "Renamed";
    });
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY) as string;
    expect(JSON.parse(raw).sources[0].name).toBe("Renamed");
  });

  it("resetDemo restores the seed", () => {
    update((s) => s.sources.splice(0, s.sources.length));
    expect(getState().sources.length).toBe(0);
    resetDemo();
    expect(getState().sources.length).toBeGreaterThan(0);
  });

  it("reseeds when the stored version does not match", () => {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify({ version: -1, sources: [] }));
    resetCache();
    expect(getState().sources.length).toBeGreaterThan(0);
  });

  it("reseeds when localStorage contains invalid JSON", () => {
    window.localStorage.setItem(DEMO_STORAGE_KEY, "not-json{{{");
    resetCache();
    expect(getState().sources.length).toBeGreaterThan(0);
  });
});
