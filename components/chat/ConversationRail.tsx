"use client";
import { Plus, MessageSquare } from "lucide-react";
import { cn } from "@/lib/cn";
import { relativeTime } from "@/lib/time";
import { Skeleton } from "@/components/ui/Skeleton";
import type { ConversationSummary } from "@/lib/types";

export function ConversationRail({
  conversations,
  activeId,
  isLoading,
  onNew,
  onSelect,
}: {
  conversations: ConversationSummary[];
  activeId: string | null;
  isLoading: boolean;
  onNew: () => void;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="hidden h-full min-h-0 w-72 shrink-0 flex-col border-r border-line bg-card/40 md:flex">
      <div className="p-3">
        <button
          onClick={onNew}
          className="flex w-full items-center justify-center gap-2 rounded-control bg-accent px-3 py-2 text-sm font-medium text-accent-fg transition hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" /> New chat
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {isLoading && (
          <div className="space-y-2 px-1">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-12" />)}
          </div>
        )}
        {!isLoading && conversations.length === 0 && (
          <div className="flex flex-col items-center gap-2 px-3 py-12 text-center text-muted">
            <MessageSquare className="h-5 w-5" />
            <p className="text-xs">No conversations yet</p>
          </div>
        )}
        {!isLoading &&
          conversations.map((c) => {
            const active = c.conversation_id === activeId;
            return (
              <button
                key={c.conversation_id}
                onClick={() => onSelect(c.conversation_id)}
                className={cn(
                  "mb-1 flex w-full flex-col gap-0.5 rounded-control px-3 py-2 text-left transition",
                  active ? "bg-accent-soft" : "hover:bg-canvas",
                )}
              >
                <span className={cn("truncate text-sm", active ? "font-medium text-accent" : "text-ink")}>
                  {c.title}
                </span>
                <span className="text-xs text-muted">
                  {relativeTime(c.updated_at)} · {c.message_count} msgs
                </span>
              </button>
            );
          })}
      </div>
    </div>
  );
}
