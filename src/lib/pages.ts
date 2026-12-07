import { formatDate } from './utils';
import type { Clause, RegulationDocument } from '../types';

export interface PageBlock {
  kind: 'heading' | 'text' | 'clause' | 'note';
  text: string;
  clauseId?: string;
}

export interface DocPage {
  page: number;
  blocks: PageBlock[];
}

const SECTIONS: Record<RegulationDocument['type'], string[]> = {
  regulation: [
    'Preliminary',
    'Definitions',
    'Admission and registration',
    'Attendance',
    'Assessment and examinations',
    'Promotion and graduation',
    'Backlogs and supplementary examinations',
    'Revaluation and answer scripts',
    'Miscellaneous provisions',
  ],
  amendment: ['Resolution', 'Amended provision', 'Effective date'],
  circular: ['Circular', 'Instructions', 'Compliance'],
  'exam-notice': ['Schedule', 'Instructions to candidates', 'Registration'],
  calendar: ['Academic calendar', 'Semester dates', 'Examination windows'],
};

const FILLER =
  'This page contains placeholder body text for a synthetic demo document. Only clause-level extracts are authored in this prototype; everything else is generated filler and carries no regulatory meaning.';

function textToBlocks(text: string): PageBlock[] {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => ({ kind: 'text' as const, text: p }));
}

/** Pages for the document viewer. Uploaded documents show their real extracted text. */
export function getDocumentPages(doc: RegulationDocument, clauses: Clause[]): DocPage[] {
  if (doc.extractedPages?.length) {
    return doc.extractedPages.map((t, i) => ({ page: i + 1, blocks: textToBlocks(t) }));
  }
  const docClauses = clauses
    .filter((c) => c.docId === doc.id)
    .sort((a, b) => a.page - b.page || a.number.localeCompare(b.number));
  const total = Math.max(doc.pages, ...docClauses.map((c) => c.page), 1);
  const sections = SECTIONS[doc.type];
  const pages: DocPage[] = [];

  for (let p = 1; p <= total; p++) {
    const blocks: PageBlock[] = [];
    if (p === 1) {
      blocks.push({ kind: 'heading', text: doc.title });
      blocks.push({
        kind: 'text',
        text: `${doc.code} · issued by the ${doc.authority} · published ${formatDate(doc.publicationDate)} · effective ${formatDate(doc.effectiveStart)}${
          doc.effectiveEnd ? ` to ${formatDate(doc.effectiveEnd)}` : ''
        }.`,
      });
      blocks.push({ kind: 'text', text: doc.summary });
      blocks.push({ kind: 'note', text: 'Synthetic demo document. Not an official regulation of any university.' });
    } else {
      blocks.push({ kind: 'heading', text: `${sections[(p - 2) % sections.length]}` });
      blocks.push({ kind: 'text', text: FILLER });
    }
    for (const c of docClauses.filter((x) => x.page === p)) {
      blocks.push({ kind: 'heading', text: `${c.number} — ${c.title}` });
      blocks.push({ kind: 'clause', text: c.text, clauseId: c.id });
    }
    pages.push({ page: p, blocks });
  }
  return pages;
}

export function pagesToText(pages: DocPage[]): string[] {
  return pages.map((p) => p.blocks.map((b) => b.text).join('\n'));
}
