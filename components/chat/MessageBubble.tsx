import { cn } from "@/lib/cn";
import { Spinner } from "@/components/ui/Spinner";
import { CitationPills } from "./CitationPills";
import { MarkdownContent } from "./MarkdownContent";
import type { ChatMessage } from "@/hooks/useChat";

export function MessageBubble({ message }: { message: ChatMessage }) {
  if (message.role === "pending") {
    return (
      <div className="flex justify-start">
        <div className="rounded-card border border-line bg-card px-4 py-3 shadow-xs">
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
          isUser
            ? "bg-accent text-accent-fg"
            : "border border-line bg-card text-ink shadow-xs",
          message.role === "error" && "border-0 bg-bad-soft text-bad",
        )}
      >
        <MarkdownContent
          content={message.content}
          tone={isUser ? "inverse" : message.role === "error" ? "error" : "default"}
        />
        {message.role === "assistant" && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <CitationPills citations={message.citations} />
          </div>
        )}
      </div>
    </div>
  );
}
