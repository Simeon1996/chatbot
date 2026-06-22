import type { ChatMessage } from "@/hooks/useChat";
import type { Citation, ConversationDetail } from "@/lib/types";

function toCitations(value: unknown): Citation[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is Citation => v !== null && typeof v === "object");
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
