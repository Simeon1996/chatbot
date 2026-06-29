// lib/demo/api.ts
import { delay } from "./config";
import { getState, update } from "./store";
import { retrieve } from "./retrieval";
import { makeDiscoveredDocument } from "./seed";
import { DEFAULT_TENANT } from "../identity";
import type {
  ChatInput,
  ChatResult,
  ChunkRecord,
  Citation,
  ConversationDetail,
  ConversationSummary,
  CreateSourceInput,
  DocumentContentBlob,
  DocumentRecord,
  Health,
  ManualSyncResult,
  Source,
  SourceType,
  SyncJob,
  SyncPolicy,
} from "../types";

const ALL_SOURCE_TYPES: SourceType[] = [
  "url", "database", "local_path", "remote_path", "s3", "google_drive", "notion",
];

let counter = 0;
function newId(prefix: string): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}_${counter.toString(36)}`;
}
function now(): string {
  return new Date().toISOString();
}

function filenameFor(doc: DocumentRecord): string {
  const last = doc.uri.split(/[/?#]/).filter(Boolean).pop();
  return last ?? doc.title ?? "document";
}

function deriveTitle(message: string): string {
  const trimmed = message.trim().replace(/\s+/g, " ");
  return trimmed.length > 48 ? `${trimmed.slice(0, 48).trimEnd()}…` : trimmed || "New chat";
}

function dedupeCitations(citations: Citation[]): Citation[] {
  const seen = new Set<string>();
  const out: Citation[] = [];
  for (const c of citations) {
    const key = c.document_id ?? c.uri ?? JSON.stringify(c);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(c);
  }
  return out;
}

function toSummary(conv: ConversationDetail): ConversationSummary {
  const { messages: _messages, ...summary } = conv;
  return { ...summary, sources: [...summary.sources] };
}

export const demoApi = {
  health: async (): Promise<Health> => {
    await delay();
    return { status: "ok", registered_source_types: ALL_SOURCE_TYPES };
  },

  listSources: async (): Promise<Source[]> => {
    await delay();
    return [...getState().sources];
  },

  getSource: async (id: string): Promise<Source> => {
    await delay();
    const source = getState().sources.find((s) => s.id === id);
    if (!source) throw new Error("Source not found");
    return source;
  },

  createSource: async (input: CreateSourceInput): Promise<Source> => {
    await delay();
    const id = newId("src");
    const ts = now();
    let policy: SyncPolicy | null = null;
    if (input.sync_policy) {
      policy = {
        id: newId("pol"),
        tenant_id: DEFAULT_TENANT,
        mode: input.sync_policy.mode,
        cron_expression: null,
        timezone: input.sync_policy.timezone ?? "UTC",
        enabled: input.sync_policy.enabled,
        created_at: ts,
        updated_at: ts,
      };
    }
    const source: Source = {
      id,
      tenant_id: DEFAULT_TENANT,
      name: input.name,
      source_type: input.source_type,
      config: input.config,
      sync_policy_id: policy?.id ?? null,
      enabled: true,
      created_at: ts,
      updated_at: ts,
      sync_policy: policy,
    };
    update((s) => {
      s.sources.unshift(source);
    });
    return source;
  },

  syncSource: async (id: string): Promise<ManualSyncResult> => {
    await delay();
    const job: SyncJob = {
      id: newId("job"),
      tenant_id: DEFAULT_TENANT,
      source_id: id,
      status: "pending",
      started_at: null,
      finished_at: null,
      error_message: null,
      stats: {},
      errors: [],
    };
    update((s) => {
      s.syncJobs.unshift(job);
    });
    return { sync_job_id: job.id, status: "pending", stats: {}, errors: [] };
  },

  getSyncJob: async (id: string): Promise<SyncJob> => {
    await delay();
    let snapshot: SyncJob | null = null;
    update((s) => {
      const job = s.syncJobs.find((j) => j.id === id);
      if (!job) return;
      if (job.status === "pending") {
        job.status = "running";
        job.started_at = now();
      } else if (job.status === "running") {
        job.status = "success";
        job.finished_at = now();
        s.seq += 1;
        const { document, chunks } = makeDiscoveredDocument(job.source_id, s.seq);
        s.documents.unshift(document);
        s.chunks.push(...chunks);
        job.stats = { documents_indexed: 1, chunks_indexed: chunks.length };
      }
      snapshot = { ...job, stats: { ...job.stats }, errors: [...job.errors] };
    });
    if (!snapshot) throw new Error("Sync job not found");
    return snapshot;
  },

  listDocuments: async (sourceId: string): Promise<DocumentRecord[]> => {
    await delay();
    return getState().documents.filter((d) => d.source_id === sourceId && !d.deleted_at);
  },

  listChunks: async (documentId: string): Promise<ChunkRecord[]> => {
    await delay();
    return getState()
      .chunks.filter((c) => c.document_id === documentId)
      .sort((a, b) => a.chunk_index - b.chunk_index);
  },

  getDocumentContent: async (documentId: string): Promise<DocumentContentBlob> => {
    await delay();
    const doc = getState().documents.find((d) => d.id === documentId);
    if (!doc) throw new Error("Document content not found");
    const text = String(doc.metadata.full_text ?? "");
    const contentType = doc.mime_type ?? "text/plain";
    return {
      blob: new Blob([text], { type: contentType }),
      contentType,
      filename: filenameFor(doc),
    };
  },

  chat: async (input: ChatInput): Promise<ChatResult> => {
    await delay();
    const state = getState();
    const result = retrieve(input.message, state.chunks, state.documents, input.selected_source_ids);
    const ts = now();
    let conversationId = input.conversation_id ?? null;
    update((s) => {
      let conv = conversationId
        ? s.conversations.find((c) => c.conversation_id === conversationId)
        : undefined;
      if (!conv) {
        conversationId = newId("conv");
        conv = {
          conversation_id: conversationId,
          title: deriveTitle(input.message),
          created_at: ts,
          updated_at: ts,
          message_count: 0,
          selected_source_ids: input.selected_source_ids,
          sources: [],
          messages: [],
        };
        s.conversations.unshift(conv);
      }
      conv.messages.push(
        { id: newId("msg"), role: "user", content: input.message, created_at: ts, metadata: {} },
        {
          id: newId("msg"),
          role: "assistant",
          content: result.answer,
          created_at: now(),
          metadata: { citations: result.citations, grounded: result.grounded },
        },
      );
      conv.message_count = conv.messages.length;
      conv.updated_at = now();
      conv.selected_source_ids = input.selected_source_ids;
      conv.sources = dedupeCitations([...conv.sources, ...result.citations]);
    });
    return {
      conversation_id: conversationId as string,
      answer: result.answer,
      citations: result.citations,
      grounded: result.grounded,
    };
  },

  listConversations: async (): Promise<ConversationSummary[]> => {
    await delay();
    return getState().conversations.map(toSummary);
  },

  getConversation: async (id: string): Promise<ConversationDetail> => {
    await delay();
    const conv = getState().conversations.find((c) => c.conversation_id === id);
    if (!conv) throw new Error("Conversation not found");
    return { ...conv, messages: [...conv.messages] };
  },
};
