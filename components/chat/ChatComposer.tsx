"use client";
import { useState } from "react";
import { Send } from "lucide-react";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import { SourceSelector } from "./SourceSelector";
import type { Source } from "@/lib/types";

export function ChatComposer({
  onSend,
  disabled,
  sources,
  selected,
  onToggleSource,
}: {
  onSend: (text: string) => void;
  disabled: boolean;
  sources: Source[];
  selected: string[];
  onToggleSource: (id: string) => void;
}) {
  const [text, setText] = useState("");
  function submit() {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setText("");
  }
  return (
    <div className="rounded-card border border-line bg-card p-3 shadow-soft">
      <Textarea
        rows={1}
        value={text}
        placeholder="Ask your sources…"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
        className="max-h-40 resize-none border-0 px-1 shadow-none focus:border-0 focus-visible:ring-0"
      />
      <div className="mt-2 flex items-center justify-between">
        <SourceSelector sources={sources} selected={selected} onToggle={onToggleSource} />
        <Button onClick={submit} loading={disabled} disabled={disabled}>
          <Send className="h-4 w-4" /> Ask
        </Button>
      </div>
    </div>
  );
}
