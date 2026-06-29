export type SourceType =
  | "url" | "database" | "local_path" | "remote_path" | "s3" | "google_drive" | "notion";

export type SyncMode =
  | "manual" | "every_15_minutes" | "hourly" | "daily" | "weekly" | "monthly";

export type SyncJobStatus =
  | "pending" | "running" | "success" | "partial_success" | "failed" | "cancelled";

export const TERMINAL_SYNC_STATUSES: SyncJobStatus[] = [
  "success", "partial_success", "failed", "cancelled",
];

export function isTerminalStatus(status: SyncJobStatus | undefined): boolean {
  return status !== undefined && TERMINAL_SYNC_STATUSES.includes(status);
}

export interface SyncPolicy {
  id: string;
  tenant_id: string;
  mode: SyncMode;
  cron_expression: string | null;
  timezone: string;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface Source {
  id: string;
  tenant_id: string;
  name: string;
  source_type: SourceType;
  config: Record<string, unknown>;
  sync_policy_id: string | null;
  enabled: boolean;
  created_at: string;
  updated_at: string;
  sync_policy: SyncPolicy | null;
}

export interface SyncJob {
  id: string;
  tenant_id: string;
  source_id: string;
  status: SyncJobStatus;
  started_at: string | null;
  finished_at: string | null;
  error_message: string | null;
  stats: Record<string, unknown>;
  errors: Array<Record<string, unknown>>;
}

export interface ManualSyncResult {
  sync_job_id: string;
  status: SyncJobStatus;
  stats: Record<string, unknown>;
  errors: Array<Record<string, unknown>>;
}

export interface DocumentRecord {
  id: string;
  tenant_id: string;
  source_id: string;
  external_id: string;
  uri: string;
  title: string | null;
  mime_type: string | null;
  content_hash: string;
  metadata: Record<string, unknown>;
  last_seen_at: string;
  deleted_at: string | null;
}

export interface ChunkRecord {
  id: string;
  tenant_id: string;
  source_id: string;
  document_id: string;
  chunk_index: number;
  text: string;
  metadata: Record<string, unknown>;
}

export interface DocumentContentBlob {
  blob: Blob;
  contentType: string;
  filename: string | null;
}

export interface Citation {
  document_id: string | null;
  source_id: string | null;
  uri: string | null;
  title: string | null;
}

export interface ConversationSummary {
  conversation_id: string;
  title: string;
  created_at: string;
  updated_at: string;
  message_count: number;
  selected_source_ids: string[];
  sources: Citation[];
}

export interface ConversationMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  created_at: string;
  metadata: Record<string, unknown>;
}

export interface ConversationDetail extends ConversationSummary {
  messages: ConversationMessage[];
}

export interface ChatResult {
  conversation_id: string;
  answer: string;
  citations: Citation[];
  grounded: boolean;
}

export interface Health {
  status: string;
  registered_source_types: string[];
}

export interface CreateSourceInput {
  name: string;
  source_type: SourceType;
  config: Record<string, unknown>;
  sync_policy?: { mode: SyncMode; enabled: boolean; timezone?: string | null };
}

export interface ChatInput {
  message: string;
  conversation_id?: string | null;
  selected_source_ids: string[];
}
