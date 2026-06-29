import { describe, it, expect } from "vitest";
import {
  buildUpstreamUrl,
  buildUpstreamHeaders,
  isJsonResponse,
  normalizeUpstream,
  passthroughHeaders,
} from "./proxy";

describe("buildUpstreamUrl", () => {
  it("joins path segments and preserves search", () => {
    expect(buildUpstreamUrl("http://h:8000", ["sources", "abc"], "?q=1")).toBe(
      "http://h:8000/sources/abc?q=1",
    );
  });
  it("works with empty search", () => {
    expect(buildUpstreamUrl("http://h:8000", ["health"], "")).toBe("http://h:8000/health");
  });
});

describe("buildUpstreamHeaders", () => {
  it("sets content-type and identity headers", () => {
    expect(buildUpstreamHeaders({ tenantId: "acme", userId: "alice" })).toEqual({
      "Content-Type": "application/json",
      "X-Tenant-Id": "acme",
      "X-User-Id": "alice",
    });
  });
});

describe("normalizeUpstream", () => {
  it("passes through JSON on success", async () => {
    const res = new Response(JSON.stringify({ ok: true }), { status: 200 });
    expect(await normalizeUpstream(res)).toEqual({ status: 200, body: { ok: true } });
  });
  it("maps FastAPI detail to a normalized error on failure", async () => {
    const res = new Response(JSON.stringify({ detail: "Source not found" }), { status: 404 });
    expect(await normalizeUpstream(res)).toEqual({
      status: 404,
      body: { error: "Source not found" },
    });
  });
  it("handles empty bodies", async () => {
    const res = new Response("", { status: 200 });
    expect(await normalizeUpstream(res)).toEqual({ status: 200, body: null });
  });
  it("stringifies a non-string detail (FastAPI validation errors)", async () => {
    const res = new Response(JSON.stringify({ detail: [{ msg: "bad", loc: ["body"] }] }), { status: 422 });
    const out = await normalizeUpstream(res);
    expect(out.status).toBe(422);
    expect(out.body).toEqual({ error: JSON.stringify([{ msg: "bad", loc: ["body"] }]) });
  });
  it("does not throw on a non-JSON error body", async () => {
    const res = new Response("Internal Server Error", { status: 500 });
    const out = await normalizeUpstream(res);
    expect(out).toEqual({ status: 500, body: { error: "Internal Server Error" } });
  });
});

describe("raw upstream helpers", () => {
  it("detects JSON content types", () => {
    expect(
      isJsonResponse(new Response("{}", { headers: { "content-type": "application/json" } })),
    ).toBe(true);
    expect(
      isJsonResponse(new Response("{}", { headers: { "content-type": "application/problem+json" } })),
    ).toBe(true);
    expect(
      isJsonResponse(new Response("hello", { headers: { "content-type": "text/plain" } })),
    ).toBe(false);
  });

  it("copies document response headers for passthrough", () => {
    const headers = passthroughHeaders(
      new Response("hello", {
        headers: {
          "content-type": "text/plain",
          "content-length": "5",
          "content-disposition": 'inline; filename="hello.txt"',
          "x-internal": "skip",
        },
      }),
    );

    expect(headers.get("content-type")).toBe("text/plain");
    expect(headers.get("content-length")).toBe("5");
    expect(headers.get("content-disposition")).toBe('inline; filename="hello.txt"');
    expect(headers.get("x-internal")).toBeNull();
  });
});
