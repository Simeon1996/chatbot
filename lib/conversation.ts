import type { ChatMessage } from "@/hooks/useChat";
import type { Citation, ConversationDetail } from "@/lib/types";

function toCitations(value: unknown): Citation[] {
  return Array.isArray(value) ? (value as Citation[]) : [];
}

export function messagesFromConversation(detail: ConversationDetail): ChatMessage[] {
  const out: ChatMessage[] = [];
  for (const m of detail.messages) {
    if (m.role === "user") {
      out.push({ id: m.id, role: "user", content: m.content });
    } else if (m.role === "assistant") {
      out.push({
        id: m.id,
        role: "assistant",
        content: m.content,
        citations: toCitations(m.metadata?.citations),
        grounded: m.metadata?.grounded === true,
      });
    }
    // system messages are skipped in v1
  }
  return out;
}
