export const qk = {
  health: ["health"] as const,
  sources: ["sources"] as const,
  source: (id: string) => ["sources", id] as const,
  documents: (sourceId: string) => ["sources", sourceId, "documents"] as const,
  chunks: (documentId: string) => ["documents", documentId, "chunks"] as const,
  documentContent: (documentId: string) => ["documents", documentId, "content"] as const,
  syncJob: (id: string) => ["sync-jobs", id] as const,
  conversations: ["conversations"] as const,
  conversation: (id: string) => ["conversations", id] as const,
};
