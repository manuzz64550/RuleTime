import dagre from '@dagrejs/dagre';
import { MarkerType, Position, type Edge, type Node } from '@xyflow/react';
import { BATCHES, SCHEMES } from '../../data/schemes';
import { formatCondition, TOPIC_LABEL } from '../../lib/labels';
import { formatDate } from '../../lib/utils';
import type { Clause, Conflict, EdgeType, NodeType, RegulationDocument, SchemeId } from '../../types';
import { semesterAt } from './temporal';

export interface GNodeData extends Record<string, unknown> {
  label: string;
  sub: string;
  nodeType: NodeType;
  refId: string;
  status: 'active' | 'superseded' | 'pending' | 'conflict' | 'neutral';
  date: string;
  meta: { k: string; v: string }[];
  dimmed?: boolean;
}

export interface GEdgeData extends Record<string, unknown> {
  edgeType: EdgeType;
  label: string;
}

export interface GraphFilter {
  nodeTypes: NodeType[];
  edgeTypes: EdgeType[];
  scheme: SchemeId | 'all';
  asOf: string | null;
  search: string;
}

export const NODE_SIZE: Record<NodeType, { w: number; h: number }> = {
  regulation: { w: 232, h: 72 },
  amendment: { w: 232, h: 66 },
  circular: { w: 224, h: 66 },
  clause: { w: 214, h: 60 },
  scheme: { w: 176, h: 58 },
  batch: { w: 168, h: 54 },
  condition: { w: 186, h: 52 },
  conflict: { w: 206, h: 66 },
};

export const EDGE_COLOR: Record<EdgeType, string> = {
  AMENDS: '#6366f1',
  SUPERSEDES: '#64748b',
  CONTRADICTS: '#ef4444',
  APPLIES_TO: '#10b981',
  REFERENCES: '#94a3b8',
  EXEMPTS: '#f59e0b',
  DEPENDS_ON: '#0ea5e9',
};

export const NODE_COLOR: Record<NodeType, string> = {
  regulation: '#4f46e5',
  amendment: '#7c3aed',
  circular: '#0ea5e9',
  clause: '#64748b',
  scheme: '#0f172a',
  batch: '#14b8a6',
  condition: '#f59e0b',
  conflict: '#ef4444',
};

export interface GraphResult {
  nodes: Node<GNodeData>[];
  edges: Edge<GEdgeData>[];
  counts: Record<NodeType, number>;
  totalNodes: number;
  totalEdges: number;
}

const docNode = (id: string) => `doc:${id}`;
const clauseNode = (id: string) => `clause:${id}`;

export function buildGraph(
  ctx: { clauses: Clause[]; docs: RegulationDocument[]; conflicts: Conflict[] },
  f: GraphFilter,
): GraphResult {
  const nodes: Node<GNodeData>[] = [];
  const edges: Edge<GEdgeData>[] = [];
  const layoutEdges: { source: string; target: string }[] = [];
  const counts: Record<NodeType, number> = { regulation: 0, clause: 0, circular: 0, amendment: 0, scheme: 0, batch: 0, condition: 0, conflict: 0 };
  const showClauses = f.nodeTypes.includes('clause');
  const has = (t: NodeType) => f.nodeTypes.includes(t);
  const edgeOn = (t: EdgeType) => f.edgeTypes.includes(t);
  const inTime = (d: { effectiveStart: string; effectiveEnd: string | null }) =>
    !f.asOf || (d.effectiveStart <= f.asOf && (!d.effectiveEnd || d.effectiveEnd >= f.asOf));

  const present = new Set<string>();
  const addNode = (n: Node<GNodeData>) => {
    nodes.push(n);
    present.add(n.id);
    counts[n.data.nodeType] += 1;
  };
  const addEdge = (source: string, target: string, type: EdgeType, label: string, idSuffix = '') => {
    if (!present.has(source) || !present.has(target)) return;
    if (!edgeOn(type)) return;
    edges.push({
      id: `${type}-${source}-${target}${idSuffix}`,
      source,
      target,
      type: 'smoothstep',
      animated: type === 'CONTRADICTS',
      label,
      data: { edgeType: type, label },
      style: { stroke: EDGE_COLOR[type], strokeWidth: type === 'CONTRADICTS' ? 2 : 1.5 },
      labelStyle: { fontSize: 10, fill: EDGE_COLOR[type], fontWeight: 600 },
      labelBgStyle: { fill: 'transparent' },
      markerEnd: { type: MarkerType.ArrowClosed, color: EDGE_COLOR[type], width: 16, height: 16 },
    });
  };

  // Documents
  for (const d of ctx.docs) {
    const nt: NodeType = d.type === 'regulation' ? 'regulation' : d.type === 'amendment' ? 'amendment' : 'circular';
    if (!has(nt)) continue;
    if (f.scheme !== 'all' && d.schemeIds.length && !d.schemeIds.includes(f.scheme)) continue;
    if (f.asOf && (d.status === 'under-review' || d.status === 'rejected' || !inTime(d))) continue;
    addNode({
      id: docNode(d.id),
      type: 'rt',
      position: { x: 0, y: 0 },
      data: {
        label: d.code,
        sub: d.title,
        nodeType: nt,
        refId: d.id,
        status: d.status === 'superseded' ? 'superseded' : d.status === 'active' ? 'active' : 'pending',
        date: d.publicationDate,
        meta: [
          { k: 'Type', v: d.type },
          { k: 'Authority', v: `${d.authority} (rank ${d.authorityRank})` },
          { k: 'Published', v: formatDate(d.publicationDate) },
          { k: 'Effective', v: `${formatDate(d.effectiveStart)} → ${d.effectiveEnd ? formatDate(d.effectiveEnd) : 'open'}` },
          { k: 'Status', v: d.status },
          { k: 'Schemes', v: d.schemeIds.length ? d.schemeIds.map((s) => s.replace('SCHEME-', '')).join(', ') : 'not stated' },
        ],
      },
    });
  }

  // Document-level relations
  for (const d of ctx.docs) {
    if (!present.has(docNode(d.id))) continue;
    d.amends.forEach((t) => addEdge(docNode(d.id), docNode(t), 'AMENDS', 'AMENDS'));
    d.supersedes.forEach((t) => addEdge(docNode(d.id), docNode(t), 'SUPERSEDES', 'SUPERSEDES'));
    d.references.forEach((t) => addEdge(docNode(d.id), docNode(t), 'REFERENCES', 'REFERENCES'));
  }

  // Clauses
  if (showClauses) {
    for (const c of ctx.clauses) {
      if (c.status === 'pending') continue;
      const d = ctx.docs.find((x) => x.id === c.docId);
      if (!d) continue;
      if (f.scheme !== 'all' && d.schemeIds.length && !d.schemeIds.includes(f.scheme)) continue;
      if (f.asOf && !inTime(c)) continue;
      addNode({
        id: clauseNode(c.id),
        type: 'rt',
        position: { x: 0, y: 0 },
        data: {
          label: `${c.number} · ${TOPIC_LABEL[c.topic]}`,
          sub: c.condition ? formatCondition(c.condition) : c.title,
          nodeType: 'clause',
          refId: c.id,
          status: c.status === 'superseded' ? 'superseded' : 'active',
          date: c.effectiveStart,
          meta: [
            { k: 'Document', v: d.code },
            { k: 'Page', v: `p.${c.page}` },
            { k: 'Stance', v: c.stance },
            { k: 'Threshold', v: formatCondition(c.condition) },
            { k: 'Effective', v: `${formatDate(c.effectiveStart)} → ${c.effectiveEnd ? formatDate(c.effectiveEnd) : 'open'}` },
            { k: 'Text', v: c.text },
          ],
        },
      });
      if (present.has(docNode(d.id))) layoutEdges.push({ source: docNode(d.id), target: clauseNode(c.id) });
    }
    for (const c of ctx.clauses) {
      if (!present.has(clauseNode(c.id))) continue;
      if (c.amends) addEdge(clauseNode(c.id), clauseNode(c.amends), 'AMENDS', 'AMENDS');
      if (c.supersedes) addEdge(clauseNode(c.id), clauseNode(c.supersedes), 'SUPERSEDES', 'SUPERSEDES');
      c.references.forEach((t) => addEdge(clauseNode(c.id), clauseNode(t), 'REFERENCES', 'REFERENCES'));
      c.exempts.forEach((t) => addEdge(clauseNode(c.id), clauseNode(t), 'EXEMPTS', 'EXEMPTS'));
      c.dependsOn.forEach((t) => addEdge(clauseNode(c.id), clauseNode(t), 'DEPENDS_ON', 'DEPENDS_ON'));
    }
  }

  // Conditions
  if (has('condition')) {
    const condNodes = new Map<string, { metric: string; text: string; clauses: Clause[] }>();
    for (const c of ctx.clauses) {
      if (!c.condition || !present.has(clauseNode(c.id))) continue;
      const key = `${c.condition.metric}|${c.condition.operator}|${c.condition.value}`;
      if (!condNodes.has(key)) condNodes.set(key, { metric: c.condition.metric, text: formatCondition(c.condition), clauses: [] });
      condNodes.get(key)!.clauses.push(c);
    }
    for (const [key, v] of condNodes) {
      const id = `cond:${key}`;
      addNode({
        id,
        type: 'rt',
        position: { x: 0, y: 0 },
        data: {
          label: v.text,
          sub: `Eligibility condition · ${v.clauses.length} clause${v.clauses.length === 1 ? '' : 's'}`,
          nodeType: 'condition',
          refId: key,
          status: 'neutral',
          date: '',
          meta: [
            { k: 'Metric', v: v.metric },
            { k: 'Cited by', v: v.clauses.map((c) => `${c.number} (${c.docId})`).join(', ') },
          ],
        },
      });
      for (const c of v.clauses) addEdge(clauseNode(c.id), id, 'DEPENDS_ON', 'DEPENDS_ON');
    }
  }

  // Conflicts
  if (has('conflict')) {
    for (const cf of ctx.conflicts) {
      if (!cf.isConflict || cf.status === 'rejected') continue;
      if (f.scheme !== 'all' && cf.affectedSchemes.length && !cf.affectedSchemes.includes(f.scheme)) continue;
      if (f.asOf && !(cf.overlapStart <= f.asOf && (!cf.overlapEnd || cf.overlapEnd >= f.asOf))) continue;
      const id = `conflict:${cf.id}`;
      addNode({
        id,
        type: 'rt',
        position: { x: 0, y: 0 },
        data: {
          label: `${cf.severity.toUpperCase()} · ${cf.kind.replace(/-/g, ' ')}`,
          sub: `${cf.docA.code} ${cf.clauseA.number} ↔ ${cf.docB.code} ${cf.clauseB.number}`,
          nodeType: 'conflict',
          refId: cf.id,
          status: 'conflict',
          date: cf.overlapStart,
          meta: [
            { k: 'Severity', v: cf.severity },
            { k: 'Confidence', v: `${cf.confidence}%` },
            { k: 'Status', v: cf.status },
            { k: 'Reason', v: cf.reason },
          ],
        },
      });
      if (showClauses && present.has(clauseNode(cf.clauseA.id)) && present.has(clauseNode(cf.clauseB.id))) {
        addEdge(id, clauseNode(cf.clauseA.id), 'CONTRADICTS', 'CONTRADICTS', '-a');
        addEdge(id, clauseNode(cf.clauseB.id), 'CONTRADICTS', 'CONTRADICTS', '-b');
      } else {
        addEdge(id, docNode(cf.docA.id), 'CONTRADICTS', 'CONTRADICTS', '-a');
        addEdge(id, docNode(cf.docB.id), 'CONTRADICTS', 'CONTRADICTS', '-b');
      }
    }
  }

  // Schemes and batches
  if (has('scheme')) {
    for (const s of SCHEMES) {
      if (f.scheme !== 'all' && s.id !== f.scheme) continue;
      addNode({
        id: `scheme:${s.id}`,
        type: 'rt',
        position: { x: 0, y: 0 },
        data: {
          label: s.name,
          sub: `${formatDate(s.effectiveFrom)} → ${s.effectiveTo ? formatDate(s.effectiveTo) : 'open'}`,
          nodeType: 'scheme',
          refId: s.id,
          status: 'neutral',
          date: s.effectiveFrom,
          meta: [
            { k: 'Admission years', v: s.admissionYears.join(', ') },
            { k: 'Description', v: s.description },
          ],
        },
      });
    }
    for (const d of ctx.docs) {
      if (!present.has(docNode(d.id))) continue;
      d.schemeIds.forEach((s) => addEdge(docNode(d.id), `scheme:${s}`, 'APPLIES_TO', 'APPLIES_TO'));
    }
  }
  if (has('batch')) {
    for (const b of BATCHES) {
      if (f.scheme !== 'all' && b.schemeId !== f.scheme) continue;
      if (f.asOf) {
        const sem = semesterAt(b, f.asOf);
        if (sem < 1 || sem > 8) continue;
      }
      addNode({
        id: `batch:${b.id}`,
        type: 'rt',
        position: { x: 0, y: 0 },
        data: {
          label: b.shortLabel,
          sub: `Semester ${b.currentSemester} · ${b.status}`,
          nodeType: 'batch',
          refId: b.id,
          status: b.status === 'alumni' ? 'superseded' : 'active',
          date: `${b.admissionYear}-07-01`,
          meta: [
            { k: 'Batch', v: b.label },
            { k: 'Scheme', v: b.schemeId.replace('SCHEME-', '') },
            { k: 'Branch', v: b.branch },
            { k: 'Current semester', v: String(b.currentSemester) },
            { k: 'Status', v: b.status },
            { k: 'Size', v: `${b.size} students` },
          ],
        },
      });
      if (has('scheme')) addEdge(`scheme:${b.schemeId}`, `batch:${b.id}`, 'APPLIES_TO', 'APPLIES_TO');
    }
    for (const d of ctx.docs) {
      if (!present.has(docNode(d.id)) || !d.batchIds) continue;
      d.batchIds.forEach((b) => addEdge(docNode(d.id), `batch:${b}`, 'APPLIES_TO', 'APPLIES_TO'));
    }
  }

  let finalNodes = nodes;
  let finalEdges = edges;
  const q = f.search.trim().toLowerCase();
  if (q) {
    const match = new Set<string>();
    for (const n of nodes) {
      const hay = `${n.data.label} ${n.data.sub} ${n.data.meta.map((m) => `${m.k} ${m.v}`).join(' ')}`.toLowerCase();
      if (hay.includes(q)) match.add(n.id);
    }
    const keep = new Set(match);
    for (const e of edges) {
      if (match.has(e.source)) keep.add(e.target);
      if (match.has(e.target)) keep.add(e.source);
    }
    finalNodes = nodes.filter((n) => keep.has(n.id));
    finalEdges = edges.filter((e) => keep.has(e.source) && keep.has(e.target));
  }

  layout(finalNodes, finalEdges, layoutEdges);
  return { nodes: finalNodes, edges: finalEdges, counts, totalNodes: finalNodes.length, totalEdges: finalEdges.length };
}

export function layout(nodes: Node<GNodeData>[], edges: Edge<GEdgeData>[], extra: { source: string; target: string }[] = []) {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: 'LR', nodesep: 26, ranksep: 120, marginx: 24, marginy: 24 });
  const ids = new Set(nodes.map((n) => n.id));
  for (const n of nodes) {
    const size = NODE_SIZE[n.data.nodeType];
    g.setNode(n.id, { width: size.w, height: size.h });
  }
  for (const e of edges) {
    if (ids.has(e.source) && ids.has(e.target)) g.setEdge(e.source, e.target);
  }
  for (const e of extra) {
    if (ids.has(e.source) && ids.has(e.target)) g.setEdge(e.source, e.target);
  }
  dagre.layout(g);
  for (const n of nodes) {
    const pos = g.node(n.id);
    const size = NODE_SIZE[n.data.nodeType];
    n.position = { x: pos.x - size.w / 2, y: pos.y - size.h / 2 };
    n.targetPosition = Position.Left;
    n.sourcePosition = Position.Right;
  }
}

/** Nodes and edges on the amendment chain or the conflict path of a selected node. */
export function computeHighlight(
  selectedId: string | null,
  edges: Edge<GEdgeData>[],
  mode: 'amendment' | 'conflict' | 'none',
): { nodeIds: Set<string>; edgeIds: Set<string> } {
  const nodeIds = new Set<string>();
  const edgeIds = new Set<string>();
  if (!selectedId || mode === 'none') return { nodeIds, edgeIds };
  const wanted: EdgeType[] = mode === 'amendment' ? ['AMENDS', 'SUPERSEDES', 'EXEMPTS'] : ['CONTRADICTS'];
  const queue = [selectedId];
  nodeIds.add(selectedId);
  while (queue.length) {
    const cur = queue.shift()!;
    for (const e of edges) {
      if (!wanted.includes(e.data?.edgeType as EdgeType)) continue;
      if (e.source === cur && !nodeIds.has(e.target)) {
        nodeIds.add(e.target);
        edgeIds.add(e.id);
        queue.push(e.target);
      } else if (e.target === cur && !nodeIds.has(e.source)) {
        nodeIds.add(e.source);
        edgeIds.add(e.id);
        queue.push(e.source);
      } else if (e.source === cur || e.target === cur) {
        edgeIds.add(e.id);
      }
    }
  }
  return { nodeIds, edgeIds };
}
