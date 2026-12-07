import { STOPWORDS } from '../../lib/labels';

export interface LexicalHit {
  page: number;
  score: number;
  snippet: string;
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOPWORDS.has(t));
}

function snippetAround(text: string, tokens: string[], radius = 130): string {
  const lower = text.toLowerCase();
  let idx = -1;
  for (const t of tokens) {
    const i = lower.indexOf(t);
    if (i >= 0 && (idx < 0 || i < idx)) idx = i;
  }
  if (idx < 0) idx = 0;
  const start = Math.max(0, idx - radius);
  const end = Math.min(text.length, idx + radius);
  const raw = text.slice(start, end).replace(/\s+/g, ' ').trim();
  return `${start > 0 ? '…' : ''}${raw}${end < text.length ? '…' : ''}`;
}

/**
 * Lexical (keyword + IDF) retrieval over page text.
 * This is NOT a semantic or embedding-based retriever; it is a transparent baseline
 * that can be swapped for a vector index through the RetrievalService interface.
 */
export function lexicalSearch(query: string, pages: string[], topK = 3): LexicalHit[] {
  const qTokens = Array.from(new Set(tokenize(query)));
  if (!qTokens.length || !pages.length) return [];
  const docs = pages.map((p) => tokenize(p));
  const N = docs.length;
  const df = new Map<string, number>();
  for (const t of qTokens) df.set(t, docs.filter((d) => d.includes(t)).length);

  const scored = docs
    .map((tokens, i) => {
      let score = 0;
      const present: string[] = [];
      for (const t of qTokens) {
        if (tokens.includes(t)) {
          score += Math.log(1 + N / (1 + (df.get(t) ?? 0)));
          present.push(t);
        }
      }
      return { page: i + 1, score, present };
    })
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return scored.map((h) => ({
    page: h.page,
    score: Number(h.score.toFixed(2)),
    snippet: snippetAround(pages[h.page - 1], h.present),
  }));
}
