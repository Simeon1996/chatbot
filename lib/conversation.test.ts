import { describe, it, expect } from "vitest";
import { messagesFromConversation } from "./conversation";
import type { ConversationDetail } from "./types";

function detail(messages: ConversationDetail["messages"]): ConversationDetail {
  return {
    conversation_id: "c1", title: "t", created_at: "", updated_at: "",
    message_count: messages.length, selected_source_ids: [], sources: [], messages,
  };
}

describe("messagesFromConversation", () => {
  it("maps user and assistant messages, recovering citations and grounded from metadata", () => {
    const out = messagesFromConversation(
      detail([
        { id: "m1", role: "user", content: "hi", created_at: "", metadata: { selected_source_ids: ["s1"] } },
        { id: "m2", role: "assistant", content: "hello", created_at: "", metadata: {
          grounded: true, citations: [{ document_id: "d1", source_id: "s1", uri: "u", title: "Doc" }],
        } },
      ]),
    );
    expect(out).toHaveLength(2);
    expect(out[0]).toEqual({ id: "m1", role: "user", content: "hi" });
    expect(out[1]).toMatchObject({ id: "m2", role: "assistant", content: "hello", grounded: true });
    expect(out[1]).toMatchObject({ citations: [{ document_id: "d1", title: "Doc" }] });
  });

  it("defaults grounded to false and citations to [] when metadata is missing or wrong-typed", () => {
    const out = messagesFromConversation(
      detail([{ id: "m1", role: "assistant", content: "x", created_at: "", metadata: {} }]),
    );
    expect(out[0]).toMatchObject({ role: "assistant", grounded: false, citations: [] });
  });

  it("skips system messages", () => {
    const out = messagesFromConversation(
      detail([{ id: "m1", role: "system", content: "sys", created_at: "", metadata: {} }]),
    );
    expect(out).toHaveLength(0);
  });

  it("filters out non-object citation entries", () => {
    const out = messagesFromConversation(
      detail([
        {
          id: "m1", role: "assistant", content: "x", created_at: "",
          metadata: { citations: [null, "bad", { document_id: "d1", source_id: null, uri: null, title: "Doc" }] },
        },
      ]),
    );
    const citations = (out[0] as { citations: unknown[] }).citations;
    expect(citations).toHaveLength(1);
    expect(out[0]).toMatchObject({ citations: [{ document_id: "d1", title: "Doc" }] });
  });
});
