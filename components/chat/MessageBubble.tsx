import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { CitationChip } from "./CitationChip";
import type { ChatMessage } from "@/hooks/useChat";

export function MessageBubble({ message }: { message: ChatMessage }) {
  if (message.role === "pending") {
    return (
      <div className="flex justify-start">
        <div className="rounded-card bg-card px-4 py-3 shadow-soft">
          <Spinner />
        </div>
      </div>
    );
  }

  const isUser = message.role === "user";
  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[680px] rounded-card px-4 py-3 text-sm leading-relaxed",
          isUser ? "bg-accent text-accent-fg" : "bg-card text-ink shadow-soft",
          message.role === "error" && "bg-bad-soft text-bad",
        )}
      >
        <p className="whitespace-pre-wrap">{message.content}</p>
        {message.role === "assistant" && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge tone={message.grounded ? "good" : "neutral"}>
              {message.grounded ? "grounded" : "ungrounded"}
            </Badge>
            {message.citations.map((c, i) => (
              <CitationChip key={`${c.document_id ?? "cit"}-${i}`} index={i + 1} citation={c} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
