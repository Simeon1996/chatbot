"use client";
import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { TopBar } from "@/components/layout/TopBar";
import { Button } from "@/components/ui/Button";
import { SourcePicker } from "@/components/chat/SourcePicker";
import { ChatThread } from "@/components/chat/ChatThread";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { useChat } from "@/hooks/useChat";
import { useSources } from "@/hooks/useSources";

export default function ChatPage() {
  const { data: sources = [] } = useSources();
  const searchParams = useSearchParams();
  const routeConversationId = searchParams.get("c");
  const { state, send, isSending } = useChat(routeConversationId);
  const [selected, setSelected] = useState<string[]>([]);
  const router = useRouter();

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  return (
    <>
      <TopBar title="Chat" />
      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-line bg-card/60 px-8 py-3">
          <SourcePicker sources={sources} selected={selected} onToggle={toggle} />
          <Button variant="outline" onClick={() => router.push("/")} className="shrink-0">
            <RotateCcw className="h-4 w-4" /> New
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto px-8 py-6">
          <div className="mx-auto max-w-3xl">
            <ChatThread messages={state.messages} />
          </div>
        </div>
        <div className="mx-auto w-full max-w-3xl px-8 pb-6">
          <ChatComposer onSend={(text) => send(text, selected)} disabled={isSending} />
        </div>
      </div>
    </>
  );
}
