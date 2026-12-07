import type { Clause, Conflict, RegulationDocument, StudentProfile } from '../types';

/**
 * Replaceable service boundaries.
 * The prototype ships browser implementations of each interface. A deployment can swap
 * them for FastAPI + PostgreSQL + Neo4j endpoints without changing the UI.
 */

export interface PdfExtractionService {
  readonly name: string;
  readonly real: boolean;
  extract(file: File, onProgress?: (fraction: number) => void): Promise<{ pages: string[]; pageCount: number; chars: number; engine: string }>;
}

export interface RetrievalService {
  readonly name: string;
  /** 'lexical' | 'semantic' */
  readonly kind: 'lexical' | 'semantic';
  search(query: string, pages: string[], topK?: number): { page: number; score: number; snippet: string }[];
}

export interface NliService {
  readonly name: string;
  /** 'pattern' | 'model' */
  readonly kind: 'pattern' | 'model';
  stance(text: string): { stance: string; cues: string[] };
  threshold(text: string): { metric: string; operator: string; value: number; unit: string } | null;
}

export interface RegulationApi {
  listDocuments(): Promise<RegulationDocument[]>;
  listClauses(): Promise<Clause[]>;
  detectConflicts(): Promise<Conflict[]>;
  ask(question: string, context: { batchId?: string; asOf?: string }): Promise<unknown>;
  evaluateEligibility(profile: StudentProfile): Promise<unknown>;
  ingestDocument(file: File, metadata: Record<string, unknown>): Promise<{ documentId: string }>;
}

export interface ServiceStatus {
  key: string;
  name: string;
  implementation: string;
  mode: 'real' | 'heuristic' | 'simulated' | 'not-connected';
  detail: string;
  replaceWith: string;
}

export const SERVICE_STATUS: ServiceStatus[] = [
  {
    key: 'reasoning',
    name: 'Temporal reasoning and conflict detection',
    implementation: 'src/services/reasoning/* (in-browser, deterministic)',
    mode: 'real',
    detail: 'Scope and date filtering, precedence, contradiction detection, eligibility evaluation and graph traversal all run for real on the shared dataset.',
    replaceWith: 'POST /api/conflicts/detect, POST /api/reasoning/evaluate',
  },
  {
    key: 'pdf',
    name: 'PDF text extraction',
    implementation: 'pdf.js in the browser',
    mode: 'real',
    detail: 'Extracts the text layer of uploaded PDFs. No OCR for scanned pages.',
    replaceWith: 'POST /api/documents/ingest (server-side extraction + OCR)',
  },
  {
    key: 'clauses',
    name: 'Clause and metadata extraction',
    implementation: 'Rule-based splitter and pattern cues',
    mode: 'heuristic',
    detail: 'Splits numbered clauses, detects thresholds, stances and topics with regular expressions. It is not a trained model and can be wrong.',
    replaceWith: 'Clause extraction model behind /api/documents/ingest',
  },
  {
    key: 'retrieval',
    name: 'Retrieval for attachments',
    implementation: 'Keyword + IDF scoring',
    mode: 'heuristic',
    detail: 'Lexical retrieval only. There is no embedding index or semantic search in this prototype.',
    replaceWith: 'Vector index (pgvector) behind /api/retrieval/search',
  },
  {
    key: 'nli',
    name: 'Natural language inference',
    implementation: 'Pattern cues',
    mode: 'heuristic',
    detail: 'Stance and contradiction cues come from lexical patterns, not from a neural NLI model.',
    replaceWith: 'NLI service behind /api/nli/compare',
  },
  {
    key: 'storage',
    name: 'Persistence',
    implementation: 'localStorage in this browser',
    mode: 'real',
    detail: 'Documents, clauses, decisions, bookmarks, chats and settings persist locally and can be reset from Settings.',
    replaceWith: 'PostgreSQL (documents, clauses, audit) + Neo4j (graph)',
  },
  {
    key: 'backend',
    name: 'Backend API',
    implementation: 'None connected',
    mode: 'not-connected',
    detail: 'No FastAPI, PostgreSQL or Neo4j instance is connected. The interfaces above describe the contract a backend would implement.',
    replaceWith: 'VITE_API_BASE_URL pointing at the FastAPI service',
  },
];
