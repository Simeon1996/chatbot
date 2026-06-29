// lib/demo/api.test.ts
import { describe, it, expect, beforeEach } from "vitest";
import { demoApi } from "./api";
import { resetDemo } from "./store";

describe("demoApi", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetDemo();
  });

  it("reports healthy with all source types", async () => {
    const health = await demoApi.health();
    expect(health.status).toBe("ok");
    expect(health.registered_source_types).toContain("notion");
  });

  it("creates a source that then appears in the list", async () => {
    const created = await demoApi.createSource({
      name: "My Docs",
      source_type: "local_path",
      config: { path: "/tmp/docs" },
      sync_policy: { mode: "manual", enabled: true },
    });
    expect(created.sync_policy?.mode).toBe("manual");
    const list = await demoApi.listSources();
    expect(list.some((s) => s.id === created.id && s.name === "My Docs")).toBe(true);
  });

  it("advances a sync job to success and grows the document list", async () => {
    const before = (await demoApi.listDocuments("src-help")).length;
    const { sync_job_id, status } = await demoApi.syncSource("src-help");
    expect(status).toBe("pending");
    await demoApi.getSyncJob(sync_job_id); // -> running
    const done = await demoApi.getSyncJob(sync_job_id); // -> success
    expect(done.status).toBe("success");
    expect(Number(done.stats.documents_indexed)).toBeGreaterThan(0);
    const after = (await demoApi.listDocuments("src-help")).length;
    expect(after).toBe(before + 1);
  });

  it("persists a chat conversation and returns citations", async () => {
    const result = await demoApi.chat({
      message: "How do I reset my password?",
      conversation_id: null,
      selected_source_ids: [],
    });
    expect(result.grounded).toBe(true);
    expect(result.citations.length).toBeGreaterThan(0);
    const detail = await demoApi.getConversation(result.conversation_id);
    expect(detail.messages.map((m) => m.role)).toEqual(["user", "assistant"]);
    const list = await demoApi.listConversations();
    expect(list.some((c) => c.conversation_id === result.conversation_id)).toBe(true);
  });

  it("serves document content as a typed blob", async () => {
    const content = await demoApi.getDocumentContent("doc-config-reference");
    expect(content.contentType).toBe("application/json");
    expect(content.filename).toBe("connector-config.json");
    expect(await content.blob.text()).toContain("connectors");
  });
});
