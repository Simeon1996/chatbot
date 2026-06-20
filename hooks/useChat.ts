"use client";
import { useReducer } from "react";
import { useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ChatResult, Citation } from "@/lib/types";

export type ChatMessage = { id: string } & (
  | { role: "user"; content: string }
  | { role: "assistant"; content: string; citations: Citation[]; grounded: boolean }
  | { role: "pending" }
  | { role: "error"; content: string }
);

export interface ChatState {
  conversationId: string | null;
  messages: ChatMessage[];
}

export type ChatAction =
  | { type: "send"; id: string; content: string }
  | { type: "receive"; result: ChatResult }
  | { type: "error"; message: string }
  | { type: "reset" };

function replacePending(messages: ChatMessage[], replacement: ChatMessage): ChatMessage[] {
  const idx = messages.findIndex((m) => m.role === "pending");
  if (idx === -1) return [...messages, replacement];
  const copy = messages.slice();
  copy[idx] = replacement;
  return copy;
}

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "send":
      return {
        ...state,
        messages: [
          ...state.messages,
          { id: action.id, role: "user", content: action.content },
          { id: `${action.id}-pending`, role: "pending" },
        ],
      };
    case "receive":
      return {
        ...state,
        conversationId: action.result.conversation_id,
        messages: replacePending(state.messages, {
          id: `${action.result.conversation_id}-${state.messages.length}`,
          role: "assistant",
          content: action.result.answer,
          citations: action.result.citations,
          grounded: action.result.grounded,
        }),
      };
    case "error":
      return {
        ...state,
        messages: replacePending(state.messages, {
          id: `err-${state.messages.length}`,
          role: "error",
          content: action.message,
        }),
      };
    case "reset":
      return { conversationId: null, messages: [] };
  }
}

export function useChat() {
  const [state, dispatch] = useReducer(chatReducer, { conversationId: null, messages: [] });

  const mutation = useMutation({
    mutationFn: (vars: { content: string; sourceIds: string[]; conversationId: string | null }) =>
      api.chat({
        message: vars.content,
        conversation_id: vars.conversationId,
        selected_source_ids: vars.sourceIds,
      }),
    onSuccess: (result) => dispatch({ type: "receive", result }),
    onError: (err: Error) => dispatch({ type: "error", message: err.message }),
  });

  function send(content: string, sourceIds: string[]) {
    const id = `${Date.now()}`;
    dispatch({ type: "send", id, content });
    mutation.mutate({ content, sourceIds, conversationId: state.conversationId });
  }

  return { state, send, reset: () => dispatch({ type: "reset" }), isSending: mutation.isPending };
}
