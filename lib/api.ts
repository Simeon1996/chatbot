import type {
  ChatInput,
  ChatResult,
  ChunkRecord,
  ConversationDetail,
  ConversationSummary,
  CreateSourceInput,
  DocumentContentBlob,
  DocumentRecord,
  Health,
  ManualSyncResult,
  Source,
  SyncJob,
} from "./types";
import { IS_DEMO } from "./demo/config";
import { demoApi } from "./demo/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/backend/${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

function filenameFromContentDisposition(value: string | null): string | null {
  if (!value) return null;
  const utf8Match = value.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match) return decodeURIComponent(utf8Match[1]);
  const match = value.match(/filename="?([^";]+)"?/i);
  return match ? match[1] : null;
}

async function requestBlob(path: string): Promise<DocumentContentBlob> {
  const res = await fetch(`/api/backend/${path}`);
  if (!res.ok) {
    const text = await res.text();
    let message = `Request failed (${res.status})`;
    if (text) {
      try {
        const data = JSON.parse(text) as { error?: unknown; detail?: unknown };
        message = String(data.error ?? data.detail ?? message);
      } catch {
        message = text;
      }
    }
    throw new Error(message);
  }
  return {
    blob: await res.blob(),
    contentType: res.headers.get("content-type") ?? "application/octet-stream",
    filename: filenameFromContentDisposition(res.headers.get("content-disposition")),
  };
}

const realApi = {
  health: () => request<Health>("health"),
  listSources: () => request<Source[]>("sources"),
  getSource: (id: string) => request<Source>(`sources/${id}`),
  createSource: (input: CreateSourceInput) =>
    request<Source>("sources", { method: "POST", body: JSON.stringify(input) }),
  syncSource: (id: string) =>
    request<ManualSyncResult>(`sources/${id}/sync`, { method: "POST" }),
  getSyncJob: (id: string) => request<SyncJob>(`sync-jobs/${id}`),
  listDocuments: (sourceId: string) =>
    request<DocumentRecord[]>(`sources/${sourceId}/documents`),
  listChunks: (documentId: string) =>
    request<ChunkRecord[]>(`documents/${documentId}/chunks`),
  getDocumentContent: (documentId: string) =>
    requestBlob(`documents/${documentId}/content`),
  chat: (input: ChatInput) =>
    request<ChatResult>("chat", { method: "POST", body: JSON.stringify(input) }),
  listConversations: () => request<ConversationSummary[]>("chat/conversations"),
  getConversation: (id: string) => request<ConversationDetail>(`chat/conversations/${id}`),
};

export const api = IS_DEMO ? demoApi : realApi;
