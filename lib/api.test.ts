import { describe, it, expect, vi, beforeEach } from "vitest";
import { api } from "./api";

function mockFetch(body: unknown, ok = true, status = 200) {
  return vi.fn().mockResolvedValue({
    ok,
    status,
    text: async () => JSON.stringify(body),
  } as Response);
}

describe("api client", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("GETs sources from the proxy", async () => {
    const fetchMock = mockFetch([{ id: "s1" }]);
    vi.stubGlobal("fetch", fetchMock);
    const result = await api.listSources();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/backend/sources");
    expect(init?.method ?? "GET").toBe("GET");
    expect(result).toEqual([{ id: "s1" }]);
  });

  it("POSTs chat with a JSON body", async () => {
    const fetchMock = mockFetch({ conversation_id: "c1", answer: "hi", citations: [], grounded: true });
    vi.stubGlobal("fetch", fetchMock);
    await api.chat({ message: "yo", selected_source_ids: ["s1"] });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/backend/chat");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ message: "yo", selected_source_ids: ["s1"] });
  });

  it("GETs raw document content from the proxy", async () => {
    const blob = new Blob(["Policy text"], { type: "text/plain" });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({
        "content-type": "text/plain",
        "content-disposition": 'inline; filename="policy.txt"',
      }),
      blob: async () => blob,
    } as Response);
    vi.stubGlobal("fetch", fetchMock);

    const result = await api.getDocumentContent("doc1");

    expect(fetchMock).toHaveBeenCalledWith("/api/backend/documents/doc1/content");
    expect(result.blob).toBe(blob);
    expect(result.contentType).toBe("text/plain");
    expect(result.filename).toBe("policy.txt");
  });

  it("throws the normalized error message on failure", async () => {
    const fetchMock = mockFetch({ error: "Source not found" }, false, 404);
    vi.stubGlobal("fetch", fetchMock);
    await expect(api.getSource("nope")).rejects.toThrow("Source not found");
  });
});
