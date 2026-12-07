import { AUTHORITY_RANK } from '../../data/documents';
import { BATCHES, SCHEMES } from '../../data/schemes';
import { detectStance, detectTopic, extractDates, extractThreshold } from '../nli/pattern';
import { extractDocument } from '../pdf/extraction';
import type { Authority, Clause, DocType, ProcessingStage, RegulationDocument, SchemeId } from '../../types';

export interface IngestMeta {
  title: string;
  code: string;
  type: DocType;
  authority: Authority;
  schemeIds: SchemeId[];
  publicationDate: string;
  effectiveStart: string;
  effectiveEnd: string | null;
  uploadedBy: string;
  summary: string;
}

export interface IngestContext {
  documents: RegulationDocument[];
  clauses: Clause[];
}

export interface IngestResult {
  doc: RegulationDocument;
  clauses: Clause[];
  stages: ProcessingStage[];
  warnings: string[];
}

const CLAUSE_HEADING = /(?:^|\n)\s*((?:R|C|E|A|T|P)\s?\d+(?:\.\d+)*)\s*[-–.:)]\s*/g;

function splitClauses(pages: string[]): { number: string; text: string; page: number }[] {
  const out: { number: string; text: string; page: number }[] = [];
  pages.forEach((pageText, pi) => {
    const matches = Array.from(pageText.matchAll(CLAUSE_HEADING));
    if (matches.length) {
      matches.forEach((m, i) => {
        const start = (m.index ?? 0) + m[0].length;
        const end = i + 1 < matches.length ? matches[i + 1].index ?? pageText.length : pageText.length;
        const text = pageText.slice(start, end).replace(/\s+/g, ' ').trim().slice(0, 700);
        if (text.length > 20) out.push({ number: m[1].replace(/\s+/, ' '), text, page: pi + 1 });
      });
    } else {
      const sentences = pageText.split(/(?<=[.!?])\s+/).filter((s) => s.length > 40);
      for (let i = 0; i < sentences.length; i += 2) {
        const chunk = sentences.slice(i, i + 2).join(' ').slice(0, 600);
        if (chunk.length > 40) out.push({ number: `P ${out.length + 1}`, text: chunk, page: pi + 1 });
      }
    }
  });
  return out;
}

/**
 * Document ingestion pipeline.
 * - Text extraction is real (PDF.js in the browser).
 * - Clause, metadata and relationship extraction are rule-based heuristics, not ML models.
 * - Nothing becomes active until a human verifies it in Administration.
 */
export async function ingestDocument(
  file: File,
  meta: IngestMeta,
  ctx: IngestContext,
  onStage: (stages: ProcessingStage[]) => void,
): Promise<IngestResult> {
  const docId = `DOC-${Date.now().toString(36).toUpperCase()}`;
  const stages: ProcessingStage[] = [
    { key: 'extraction', label: 'Text extraction', mode: 'real', status: 'pending', detail: '' },
    { key: 'clauses', label: 'Clause extraction', mode: 'heuristic', status: 'pending', detail: '' },
    { key: 'metadata', label: 'Metadata identification', mode: 'heuristic', status: 'pending', detail: '' },
    { key: 'relationships', label: 'Relationship mapping', mode: 'heuristic', status: 'pending', detail: '' },
    { key: 'review', label: 'Human review', mode: 'real', status: 'pending', detail: '' },
  ];
  const update = (key: ProcessingStage['key'], patch: Partial<ProcessingStage>) => {
    const s = stages.find((x) => x.key === key)!;
    Object.assign(s, patch);
    onStage([...stages]);
  };
  const tick = () => new Promise((r) => setTimeout(r, 120));
  const warnings: string[] = [];

  // 1. Extraction
  update('extraction', { status: 'running' });
  const t0 = performance.now();
  let extraction;
  try {
    extraction = await extractDocument(file);
  } catch (e) {
    extraction = { pages: [], pageCount: 0, chars: 0, mode: 'unavailable' as const, engine: 'none', note: `Extraction failed: ${(e as Error).message}` };
  }
  update('extraction', {
    status: extraction.mode === 'real' ? 'done' : 'failed',
    detail: `${extraction.engine}. ${extraction.note}`,
    durationMs: Math.round(performance.now() - t0),
  });
  if (extraction.mode !== 'real') throw new Error(extraction.note);
  if (extraction.chars === 0) {
    throw new Error('No extractable text was found. OCR is unavailable for scanned or image-only PDFs.');
  }
  await tick();

  // 2. Clause extraction
  update('clauses', { status: 'running' });
  const raw = extraction.mode === 'real' ? splitClauses(extraction.pages) : [];
  const numbered = raw.filter((r) => !r.number.startsWith('P ')).length;
  update('clauses', {
    status: extraction.mode === 'real' ? 'done' : 'skipped',
    detail:
      extraction.mode !== 'real'
        ? 'Skipped: no text to analyse.'
        : `${raw.length} candidate clause${raw.length === 1 ? '' : 's'} (${numbered} with a clause number). Rule-based splitter; every clause is unverified.`,
  });
  await tick();

  // 3. Metadata identification
  update('metadata', { status: 'running' });
  const fullText = extraction.pages.join('\n');
  const dates = extractDates(fullText);
  const mentionedSchemes = SCHEMES.filter((s) => new RegExp(`${s.code}\\s+scheme|scheme\\s+${s.code}`, 'i').test(fullText)).map((s) => s.id);
  const mentionedBatches = BATCHES.filter((b) => new RegExp(`${b.admissionYear}\\s+admission`, 'i').test(fullText)).map((b) => b.id);
  if (mentionedSchemes.length && !mentionedSchemes.every((s) => meta.schemeIds.includes(s))) {
    warnings.push(`The text mentions ${mentionedSchemes.map((s) => s.replace('SCHEME-', 'Scheme ')).join(', ')} but the selected scheme differs.`);
  }
  if (!mentionedSchemes.length && extraction.mode === 'real') warnings.push('No scheme is mentioned in the text. Applicability may be ambiguous.');
  if (dates.length && !dates.some((d) => d.iso === meta.effectiveStart)) warnings.push(`Dates found in the text (${dates.slice(0, 3).map((d) => d.raw).join(', ')}) do not match the effective date entered.`);
  update('metadata', {
    status: extraction.mode === 'real' ? 'done' : 'skipped',
    detail:
      extraction.mode !== 'real'
        ? 'Skipped.'
        : `Dates found: ${dates.length}. Schemes mentioned: ${mentionedSchemes.length || 'none'}. Batches mentioned: ${mentionedBatches.length || 'none'}. ${warnings.length ? `${warnings.length} mismatch${warnings.length === 1 ? '' : 'es'} with the entered metadata.` : 'No mismatch with the entered metadata.'}`,
  });
  await tick();

  // 4. Relationship mapping
  update('relationships', { status: 'running' });
  const codeRefs = Array.from(new Set(fullText.match(/SYN\/[A-Z]+\/[0-9A-Z/-]+/g) ?? []));
  const referencedDocs = ctx.documents.filter((d) => codeRefs.includes(d.code));
  const clauseRefs = Array.from(new Set(fullText.match(/\b[RCET]\s?\d+(?:\.\d+)+\b/g) ?? []));
  update('relationships', {
    status: extraction.mode === 'real' ? 'done' : 'skipped',
    detail:
      extraction.mode !== 'real'
        ? 'Skipped.'
        : `Document codes cited: ${referencedDocs.length ? referencedDocs.map((d) => d.code).join(', ') : 'none'}. Clause numbers cited: ${clauseRefs.length ? clauseRefs.join(', ') : 'none'}.`,
  });
  await tick();

  // Build clauses
  const clauses: Clause[] = raw.map((r, i) => {
    const topic = detectTopic(r.text);
    const threshold = extractThreshold(r.text);
    const stance = detectStance(r.text);
    const keyDate = extractDates(r.text)[0]?.iso;
    const id = `CL-${docId}-${r.number.replace(/\s+/g, '')}-${i}`;
    const citesClause = clauseRefs.filter((n) => r.text.includes(n));
    const references = ctx.clauses.filter((c) => citesClause.includes(c.number) && ctx.documents.find((d) => d.id === c.docId && referencedDocs.some((rd) => rd.id === d.id))).map((c) => c.id);
    const amendsTarget = ctx.clauses.find((c) => c.number === r.number && referencedDocs.some((rd) => rd.id === c.docId) && topic && c.topic === topic.topic);
    return {
      id,
      docId,
      number: r.number,
      title: r.text.slice(0, 60).replace(/\s+\S*$/, '') + (r.text.length > 60 ? '…' : ''),
      page: r.page,
      text: r.text,
      topic: topic?.topic ?? 'registration',
      aspect: topic?.aspect ?? 'unclassified',
      stance: stance.stance,
      scope: { schemes: meta.schemeIds, ...(mentionedBatches.length ? { batches: mentionedBatches } : {}) },
      scopeUnclear: meta.schemeIds.length === 0,
      condition: threshold ? { metric: threshold.metric, operator: threshold.operator, value: threshold.value, unit: threshold.unit } : null,
      keyDate,
      publicationDate: meta.publicationDate,
      effectiveStart: meta.effectiveStart,
      effectiveEnd: meta.effectiveEnd,
      exceptions: [],
      amends: amendsTarget?.id,
      references,
      exempts: [],
      dependsOn: [],
      status: 'pending',
      verification: 'unverified',
      origin: 'upload',
      verificationNote: `Heuristic extraction. Stance cues: ${stance.cues.join('; ')}.${threshold ? ` Threshold cue: ${threshold.cue}.` : ''}${topic ? ` ${topic.cues.join('; ')}.` : ' No topic cue matched; topic defaulted.'}`,
    } satisfies Clause;
  });

  // 5. Review
  update('review', { status: 'done', detail: 'Document saved as pending verification. Clauses are excluded from reasoning until an administrator approves the document.' });

  const doc: RegulationDocument = {
    id: docId,
    code: meta.code,
    title: meta.title,
    type: meta.type,
    authority: meta.authority,
    authorityRank: AUTHORITY_RANK[meta.authority],
    schemeIds: meta.schemeIds,
    batchIds: mentionedBatches.length ? mentionedBatches : undefined,
    publicationDate: meta.publicationDate,
    effectiveStart: meta.effectiveStart,
    effectiveEnd: meta.effectiveEnd,
    status: 'pending-verification',
    version: '0.1',
    pages: Math.max(1, extraction.pageCount),
    fileSize: `${Math.max(1, Math.round(file.size / 1024))} KB`,
    summary: meta.summary,
    uploadedBy: meta.uploadedBy,
    supersedes: [],
    amends: [],
    amendedBy: [],
    references: referencedDocs.map((d) => d.id),
    versions: [{ version: '0.1', date: meta.publicationDate, note: 'Uploaded; awaiting verification', status: 'pending-verification' }],
    origin: 'upload',
    fileName: file.name,
    extractedPages: extraction.pages,
    processing: stages,
  };

  return { doc, clauses, stages, warnings };
}
