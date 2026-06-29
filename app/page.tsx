"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ConversationRail } from "@/components/chat/ConversationRail";
import { ChatThread } from "@/components/chat/ChatThread";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { HealthDot } from "@/components/layout/HealthDot";
import { useChat } from "@/hooks/useChat";
import { useConversations } from "@/hooks/useConversations";
import { useConversation } from "@/hooks/useConversation";
import { useSources } from "@/hooks/useSources";

function ChatView() {
  const router = useRouter();
  const params = useSearchParams();
  const activeId = params.get("c");

  const { data: conversations = [], isLoading: railLoading } = useConversations();
  const { data: detail } = useConversation(activeId);
  const { data: sources = [] } = useSources();
  const { state, send, isSending } = useChat(activeId, detail);

  const [selected, setSelected] = useState<string[]>([]);
  const prefilledId = useRef<string | null>(null);
  useEffect(() => {
    if (activeId === null) {
      if (prefilledId.current !== null) {
        prefilledId.current = null;
        setSelected([]);
      }
      return;
    }
    if (activeId !== prefilledId.current && detail) {
      prefilledId.current = activeId;
      setSelected(detail.selected_source_ids ?? []);
    }
  }, [activeId, detail]);

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  const title =
    conversations.find((c) => c.conversation_id === activeId)?.title ?? "New chat";

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      <ConversationRail
        conversations={conversations}
        activeId={activeId}
        isLoading={railLoading}
        onNew={() => router.push("/")}
        onSelect={(id) => router.push(`/?c=${id}`)}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <header className="shrink-0 flex items-center justify-between border-b border-line bg-canvas/80 px-6 py-4 backdrop-blur">
          <h1 className="truncate text-base font-semibold tracking-tight">{title}</h1>
          <HealthDot />
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
          <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col">
            <ChatThread messages={state.messages} />
          </div>
        </div>
        <div className="shrink-0 border-t border-line bg-canvas px-6 py-4">
          <div className="mx-auto w-full max-w-3xl">
            <ChatComposer
              onSend={(text) => send(text, selected)}
              disabled={isSending}
              sources={sources}
              selected={selected}
              onToggleSource={toggle}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={null}>
      <ChatView />
    </Suspense>
  );
}
