"use client";
import { useState } from "react";
import { Send } from "lucide-react";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";

export function ChatComposer({
  onSend, disabled,
}: {
  onSend: (text: string) => void;
  disabled: boolean;
}) {
  const [text, setText] = useState("");
  function submit() {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setText("");
  }
  return (
    <div className="flex items-end gap-2 border-t border-line bg-card p-4">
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
        className="max-h-40 resize-none"
      />
      <Button onClick={submit} loading={disabled} disabled={disabled}>
        <Send className="h-4 w-4" /> Ask
      </Button>
    </div>
  );
}
