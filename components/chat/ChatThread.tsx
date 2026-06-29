"use client";
import { MessageSquare } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { MessageBubble } from "./MessageBubble";
import type { ChatMessage } from "@/hooks/useChat";

export function ChatThread({ messages }: { messages: ChatMessage[] }) {
  if (messages.length === 0) {
    return (
      <div className="flex min-h-full flex-1 items-center justify-center">
        <EmptyState
          className="w-full"
          icon={<MessageSquare className="h-6 w-6" />}
          title="Ask your knowledge base"
          description="Choose sources below, then ask a question. Answers cite the documents they came from."
        />
      </div>
    );
  }
  return (
    <div className="w-full space-y-5">
      {messages.map((m) => (
        <MessageBubble key={m.id} message={m} />
      ))}
    </div>
  );
}
