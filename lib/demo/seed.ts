// lib/demo/seed.ts
import { DEMO_STATE_VERSION } from "./config";
import { DEFAULT_TENANT } from "../identity";
import type {
  ChunkRecord,
  ConversationDetail,
  DocumentRecord,
  Source,
  SyncJob,
  SyncMode,
  SourceType,
} from "../types";

export interface DemoState {
  version: number;
  seq: number;
  sources: Source[];
  documents: DocumentRecord[];
  chunks: ChunkRecord[];
  conversations: ConversationDetail[];
  syncJobs: SyncJob[];
}

const SEED_TS = "2026-06-20T10:00:00.000Z";

export function simpleHash(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return `demo-${h.toString(16)}`;
}

export function chunkText(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** Shared helper: builds ChunkRecords for a document. */
function buildChunks(
  documentId: string,
  sourceId: string,
  mime: string,
  title: string,
  uri: string,
  text: string,
): ChunkRecord[] {
  return chunkText(text).map((chunkBody, index) => ({
    id: `${documentId}-chunk-${index}`,
    tenant_id: DEFAULT_TENANT,
    source_id: sourceId,
    document_id: documentId,
    chunk_index: index,
    text: chunkBody,
    metadata: { title, uri, mime_type: mime },
  }));
}

function makeSource(
  id: string,
  name: string,
  sourceType: SourceType,
  config: Record<string, unknown>,
  mode: SyncMode,
): Source {
  const policyId = `${id}-policy`;
  return {
    id,
    tenant_id: DEFAULT_TENANT,
    name,
    source_type: sourceType,
    config,
    sync_policy_id: policyId,
    enabled: true,
    created_at: SEED_TS,
    updated_at: SEED_TS,
    sync_policy: {
      id: policyId,
      tenant_id: DEFAULT_TENANT,
      mode,
      cron_expression: null,
      timezone: "UTC",
      enabled: true,
      created_at: SEED_TS,
      updated_at: SEED_TS,
    },
  };
}

function makeDoc(
  source: Source,
  id: string,
  title: string,
  uri: string,
  mimeType: string,
  text: string,
): { document: DocumentRecord; chunks: ChunkRecord[] } {
  const document: DocumentRecord = {
    id,
    tenant_id: DEFAULT_TENANT,
    source_id: source.id,
    external_id: id,
    uri,
    title,
    mime_type: mimeType,
    content_hash: simpleHash(text),
    metadata: { title, uri, mime_type: mimeType, full_text: text },
    last_seen_at: SEED_TS,
    deleted_at: null,
  };
  const chunks = buildChunks(id, source.id, mimeType, title, uri, text);
  return { document, chunks };
}

export function makeDiscoveredDocument(
  sourceId: string,
  seq: number,
): { document: DocumentRecord; chunks: ChunkRecord[] } {
  const id = `disc-${sourceId}-${seq}`;
  const title = `Imported document #${seq}`;
  const uri = `lumen://imported/${sourceId}/note-${seq}.md`;
  const text =
    `# ${title}\n\n` +
    `This document was ingested by the most recent sync of this source. ` +
    `Lumen detected new content, chunked it, and indexed it so it can be retrieved in chat.\n\n` +
    `Newly synced documents appear here immediately and become searchable right away.`;
  const document: DocumentRecord = {
    id,
    tenant_id: DEFAULT_TENANT,
    source_id: sourceId,
    external_id: id,
    uri,
    title,
    mime_type: "text/markdown",
    content_hash: simpleHash(text),
    metadata: { title, uri, mime_type: "text/markdown", full_text: text },
    last_seen_at: new Date().toISOString(),
    deleted_at: null,
  };
  const chunks = buildChunks(id, sourceId, "text/markdown", title, uri, text);
  return { document, chunks };
}

export function buildSeedState(): DemoState {
  const help = makeSource(
    "src-help",
    "Lumen Help Center",
    "url",
    { url: "https://help.lumen.app" },
    "daily",
  );
  const site = makeSource(
    "src-site",
    "Product Website",
    "url",
    { url: "https://lumen.app" },
    "weekly",
  );
  const wiki = makeSource(
    "src-wiki",
    "Engineering Wiki",
    "notion",
    { workspace: "lumen-eng" },
    "manual",
  );

  const docs = [
    makeDoc(
      help,
      "doc-getting-started",
      "Getting started with Lumen",
      "https://help.lumen.app/getting-started.md",
      "text/markdown",
      "# Getting started with Lumen\n\nLumen is a customer support knowledge platform that turns your docs into a chat assistant with cited answers.\n\n## Create your workspace\nSign up at app.lumen.app and confirm your email. Your workspace is created automatically on first login.\n\n## Connect a source\nFrom Settings then Sources, add a website, a file folder, or a Notion workspace. Lumen indexes the content so you can search and chat over it.",
    ),
    makeDoc(
      help,
      "doc-reset-password",
      "Resetting your password",
      "https://help.lumen.app/reset-password.md",
      "text/markdown",
      "# Resetting your password\n\nGo to the sign-in page and click Forgot password. Enter your email and we will send a reset link that is valid for 30 minutes.\n\n## Did not get the email\nIf the reset email does not arrive, check your spam folder or contact support at support@lumen.app.\n\n## Admin reset\nAdmins can trigger a password reset for any teammate from the Members page.",
    ),
    makeDoc(
      help,
      "doc-billing-plans",
      "Billing and plans",
      "https://help.lumen.app/billing-plans.md",
      "text/markdown",
      "# Billing and plans\n\nLumen offers three plans: Free, Pro, and Enterprise.\n\n## What is included\nThe Free plan includes one source and 100 questions per month. Pro is 29 dollars per user per month and adds unlimited sources, API access, and priority support. Enterprise adds SSO and a dedicated success manager.\n\n## Manage billing\nManage billing under Settings then Billing. You can upgrade, downgrade, or cancel at any time.",
    ),
    makeDoc(
      help,
      "doc-api-keys",
      "Creating API keys",
      "https://help.lumen.app/api-keys.md",
      "text/markdown",
      "# Creating API keys\n\nGenerate an API key under Settings then Developer. Click New API key, give it a name, and copy the secret. The secret is shown only once.\n\n## Using the key\nSend the key as a Bearer token to https://api.lumen.app/v1. You can rotate or revoke keys at any time, and revoking a key takes effect immediately.",
    ),
    makeDoc(
      site,
      "doc-about",
      "About Lumen",
      "https://lumen.app/about.html",
      "text/html",
      "<h1>About Lumen</h1>\n\n<p>Lumen turns scattered documentation into a single answer engine. Ask a question and get a grounded, cited answer drawn from your own content.</p>\n\n<p>Founded in 2024, Lumen is trusted by support teams to deflect tickets with accurate, sourced answers.</p>",
    ),
    makeDoc(
      wiki,
      "doc-architecture",
      "Lumen architecture overview",
      "notion://lumen-eng/architecture.md",
      "text/markdown",
      "# Architecture overview\n\nLumen ingests documents through connectors, chunks and embeds them, and stores vectors in a search index.\n\n## Query time\nAt query time Lumen retrieves the most relevant chunks for a question and composes a cited answer from them.\n\n## Scheduling\nConnectors run on a schedule defined by each source sync policy, which can be manual, hourly, daily, weekly, or monthly.",
    ),
    makeDoc(
      wiki,
      "doc-config-reference",
      "Connector config reference",
      "notion://lumen-eng/connector-config.json",
      "application/json",
      JSON.stringify(
        {
          connectors: {
            url: { fields: ["url"] },
            local_path: { fields: ["path", "recursive", "include_globs"] },
            notion: { fields: ["workspace", "token"] },
          },
          defaults: { chunk_size: 800, overlap: 100 },
        },
        null,
        2,
      ),
    ),
  ];

  const conversations: ConversationDetail[] = [
    {
      conversation_id: "conv-seed-1",
      title: "How do I reset my password?",
      created_at: SEED_TS,
      updated_at: SEED_TS,
      message_count: 2,
      selected_source_ids: ["src-help"],
      sources: [
        {
          document_id: "doc-reset-password",
          source_id: "src-help",
          uri: "https://help.lumen.app/reset-password.md",
          title: "Resetting your password",
        },
      ],
      messages: [
        {
          id: "msg-seed-1",
          role: "user",
          content: "How do I reset my password?",
          created_at: SEED_TS,
          metadata: {},
        },
        {
          id: "msg-seed-2",
          role: "assistant",
          content:
            "Based on the connected sources, here is what I found:\n\n- From \"Resetting your password\": Go to the sign-in page and click Forgot password. Enter your email and we will send a reset link that is valid for 30 minutes.\n\nIf the email does not arrive, check spam or contact support@lumen.app.",
          created_at: SEED_TS,
          metadata: {
            grounded: true,
            citations: [
              {
                document_id: "doc-reset-password",
                source_id: "src-help",
                uri: "https://help.lumen.app/reset-password.md",
                title: "Resetting your password",
              },
            ],
          },
        },
      ],
    },
  ];

  return {
    version: DEMO_STATE_VERSION,
    seq: 100,
    sources: [help, site, wiki],
    documents: docs.map((d) => d.document),
    chunks: docs.flatMap((d) => d.chunks),
    conversations,
    syncJobs: [],
  };
}
