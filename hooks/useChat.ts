"use client";
import { useEffect, useReducer, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { qk } from "@/lib/query-keys";
import { messagesFromConversation } from "@/lib/conversation";
import type { ChatResult, Citation, ConversationDetail } from "@/lib/types";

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
  | { type: "load"; conversationId: string; messages: ChatMessage[] }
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
    case "load":
      return { conversationId: action.conversationId, messages: action.messages };
    case "reset":
      return { conversationId: null, messages: [] };
  }
}

export function useChat(routeConversationId: string | null, detail?: ConversationDetail) {
  const [state, dispatch] = useReducer(chatReducer, {
    conversationId: routeConversationId,
    messages: [],
  });
  const generation = useRef(0);
  const hydratedId = useRef<string | null>(null);
  const router = useRouter();
  const qc = useQueryClient();

  // Hydrate only when the selected conversation id changes. The `hydratedId`
  // ref also gates the generation bump, so background refetches of the same
  // conversation (e.g. after a post-send invalidation) never re-load the
  // thread or cancel an in-flight send.
  useEffect(() => {
    if (routeConversationId === null) {
      if (hydratedId.current !== null) {
        generation.current += 1;
        hydratedId.current = null;
        dispatch({ type: "reset" });
      }
      return;
    }
    if (routeConversationId !== hydratedId.current && detail) {
      generation.current += 1;
      hydratedId.current = routeConversationId;
      dispatch({
        type: "load",
        conversationId: routeConversationId,
        messages: messagesFromConversation(detail),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeConversationId, detail]);

  const mutation = useMutation({
    mutationFn: (vars: {
      content: string;
      sourceIds: string[];
      conversationId: string | null;
      generation: number;
    }) =>
      api.chat({
        message: vars.content,
        conversation_id: vars.conversationId,
        selected_source_ids: vars.sourceIds,
      }),
    onSuccess: (result, vars) => {
      if (vars.generation !== generation.current) return;
      const isNew = vars.conversationId === null;
      dispatch({ type: "receive", result });
      qc.invalidateQueries({ queryKey: qk.conversations });
      if (isNew) {
        hydratedId.current = result.conversation_id;
        router.replace(`/?c=${result.conversation_id}`);
      } else {
        qc.invalidateQueries({ queryKey: qk.conversation(result.conversation_id) });
      }
    },
    onError: (err: Error, vars) => {
      if (vars.generation !== generation.current) return;
      dispatch({ type: "error", message: err.message });
    },
  });

  function send(content: string, sourceIds: string[]) {
    const id = `${Date.now()}`;
    dispatch({ type: "send", id, content });
    mutation.mutate({
      content,
      sourceIds,
      conversationId: state.conversationId,
      generation: generation.current,
    });
  }

  return { state, send, isSending: mutation.isPending };
}
