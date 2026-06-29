import type { ChunkRecord, Citation, DocumentRecord } from "../types";

export interface RetrievalResult {
  answer: string;
  citations: Citation[];
  grounded: boolean;
}

const STOPWORDS = new Set([
  "the", "a", "an", "of", "to", "and", "or", "is", "are", "in", "on", "for",
  "how", "do", "i", "my", "me", "what", "can", "with", "you", "your", "it",
  "this", "that", "be", "as", "at", "by", "we", "us",
]);

const TOP_K = 3;

function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(
    (t) => t.length > 1 && !STOPWORDS.has(t),
  );
}

function scoreChunk(queryTerms: string[], chunkText: string): number {
  const present = new Set(tokenize(chunkText));
  let score = 0;
  for (const term of queryTerms) if (present.has(term)) score += 1;
  return score;
}

function excerpt(text: string, max = 240): string {
  const clean = text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max).trimEnd()}…` : clean;
}

export function retrieve(
  question: string,
  chunks: ChunkRecord[],
  documents: DocumentRecord[],
  selectedSourceIds: string[],
): RetrievalResult {
  const noMatch: RetrievalResult = {
    grounded: false,
    citations: [],
    answer:
      "I couldn't find anything about that in the connected sources. Try rephrasing, or connect a source that covers this topic.",
  };

  const queryTerms = tokenize(question);
  if (queryTerms.length === 0) return noMatch;

  const scope = selectedSourceIds.length
    ? chunks.filter((c) => selectedSourceIds.includes(c.source_id))
    : chunks;

  const ranked = scope
    .map((chunk, index) => ({ chunk, index, score: scoreChunk(queryTerms, chunk.text) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, TOP_K);

  if (ranked.length === 0) return noMatch;

  const docById = new Map(documents.map((d) => [d.id, d]));
  const citations: Citation[] = [];
  const seenDocs = new Set<string>();
  for (const { chunk } of ranked) {
    if (seenDocs.has(chunk.document_id)) continue;
    seenDocs.add(chunk.document_id);
    const doc = docById.get(chunk.document_id);
    citations.push({
      document_id: chunk.document_id,
      source_id: chunk.source_id,
      uri: doc?.uri ?? null,
      title: doc?.title ?? null,
    });
  }

  const bullets = ranked
    .map(({ chunk }) => {
      const title = docById.get(chunk.document_id)?.title ?? "a source";
      return `- From "${title}": ${excerpt(chunk.text)}`;
    })
    .join("\n");

  return {
    grounded: true,
    citations,
    answer: `Based on the connected sources, here is what I found:\n\n${bullets}`,
  };
}
