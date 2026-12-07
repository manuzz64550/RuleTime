export interface ExtractionResult {
  pages: string[];
  pageCount: number;
  chars: number;
  mode: 'real' | 'unavailable';
  engine: string;
  note: string;
}

type PdfLib = typeof import('pdfjs-dist');
let libPromise: Promise<PdfLib> | null = null;

async function getLib(): Promise<PdfLib> {
  if (!libPromise) {
    libPromise = (async () => {
      const pdfjs = await import('pdfjs-dist');
      const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    })();
  }
  return libPromise;
}

/**
 * Real text extraction in the browser with Mozilla PDF.js.
 * No OCR: scanned pages without a text layer return empty strings.
 */
export async function extractPdfText(file: File, onProgress?: (fraction: number) => void): Promise<ExtractionResult> {
  const pdfjs = await getLib();
  const data = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    let text = '';
    for (const item of content.items as { str?: string; hasEOL?: boolean }[]) {
      text += item.str ?? '';
      text += item.hasEOL ? '\n' : ' ';
    }
    pages.push(text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim());
    onProgress?.(i / doc.numPages);
  }
  const chars = pages.reduce((n, p) => n + p.length, 0);
  return {
    pages,
    pageCount: doc.numPages,
    chars,
    mode: 'real',
    engine: `pdf.js ${pdfjs.version} (browser)`,
    note: chars === 0 ? 'The PDF has no extractable text layer. OCR is not available in this prototype.' : `Extracted ${chars.toLocaleString()} characters from ${doc.numPages} page${doc.numPages === 1 ? '' : 's'}.`,
  };
}

export async function extractTextFile(file: File): Promise<ExtractionResult> {
  const raw = await file.text();
  const pages = raw.split('\f').map((p) => p.trim());
  const chars = pages.reduce((n, p) => n + p.length, 0);
  return { pages, pageCount: pages.length, chars, mode: 'real', engine: 'FileReader (browser)', note: `Read ${chars.toLocaleString()} characters.` };
}

export async function extractDocument(file: File, onProgress?: (fraction: number) => void): Promise<ExtractionResult> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf') || file.type === 'application/pdf') return extractPdfText(file, onProgress);
  if (name.endsWith('.txt') || name.endsWith('.md') || file.type.startsWith('text/')) return extractTextFile(file);
  return {
    pages: [],
    pageCount: 0,
    chars: 0,
    mode: 'unavailable',
    engine: 'none',
    note: `Text extraction is not implemented for ${file.type || name.split('.').pop()?.toUpperCase()} files. No document was added; use PDF, TXT or Markdown with extractable text.`,
  };
}
