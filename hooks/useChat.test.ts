import { describe, it, expect } from "vitest";
import { chatReducer, ChatState } from "./useChat";

const empty: ChatState = { conversationId: null, messages: [] };

describe("chatReducer", () => {
  it("appends a user message and a pending placeholder on send", () => {
    const next = chatReducer(empty, { type: "send", id: "p1", content: "hi" });
    expect(next.messages).toHaveLength(2);
    expect(next.messages[0]).toMatchObject({ role: "user", content: "hi" });
    expect(next.messages[1]).toMatchObject({ role: "pending" });
  });

  it("replaces the pending placeholder with the assistant answer and stores conversationId", () => {
    const sent = chatReducer(empty, { type: "send", id: "p1", content: "hi" });
    const next = chatReducer(sent, {
      type: "receive",
      result: { conversation_id: "c1", answer: "hello", citations: [], grounded: true },
    });
    expect(next.conversationId).toBe("c1");
    expect(next.messages).toHaveLength(2);
    expect(next.messages[1]).toMatchObject({ role: "assistant", content: "hello", grounded: true });
  });

  it("replaces the pending placeholder with an error on failure", () => {
    const sent = chatReducer(empty, { type: "send", id: "p1", content: "hi" });
    const next = chatReducer(sent, { type: "error", message: "boom" });
    expect(next.messages[1]).toMatchObject({ role: "error", content: "boom" });
  });

  it("clears everything on reset", () => {
    const sent = chatReducer(empty, { type: "send", id: "p1", content: "hi" });
    expect(chatReducer(sent, { type: "reset" })).toEqual(empty);
  });

  it("loads a conversation, replacing state", () => {
    const sent = chatReducer(empty, { type: "send", id: "p1", content: "hi" });
    const next = chatReducer(sent, {
      type: "load",
      conversationId: "c9",
      messages: [{ id: "m1", role: "user", content: "old" }],
    });
    expect(next).toEqual({
      conversationId: "c9",
      messages: [{ id: "m1", role: "user", content: "old" }],
    });
  });
});
