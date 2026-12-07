import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Background, Controls, ReactFlow, ReactFlowProvider, useReactFlow, type Edge, type Node } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Focus, Maximize2, Minimize2, Network, Scan, Search, X } from 'lucide-react';
import { nodeTypes } from '../components/graph/RtNode';
import { PageHeader } from '../components/common/Common';
import { Badge, Button, Card, CardBody, CardHeader, CardTitle, Input } from '../components/ui/primitives';
import { formatCondition, TOPIC_LABEL } from '../lib/labels';
import { cn, formatDate } from '../lib/utils';
import { buildGraph, computeHighlight, EDGE_COLOR, NODE_COLOR, NODE_SIZE, type GEdgeData, type GNodeData } from '../services/reasoning/graph';
import { useApp } from '../store/store';
import type { EdgeType, NodeType } from '../types';
import { useMotionMode } from '../components/motion/MotionSystem';

const ALL_NODES: NodeType[] = ['regulation', 'amendment', 'circular', 'clause', 'scheme', 'batch', 'condition', 'conflict'];
const ALL_EDGES: EdgeType[] = ['AMENDS', 'SUPERSEDES', 'CONTRADICTS', 'APPLIES_TO', 'REFERENCES', 'EXEMPTS', 'DEPENDS_ON'];

const NODE_LABEL: Record<NodeType, string> = {
  regulation: 'Regulation',
  amendment: 'Amendment',
  circular: 'Circular / notice',
  clause: 'Clause',
  scheme: 'Scheme',
  batch: 'Student batch',
  condition: 'Eligibility condition',
  conflict: 'Conflict',
};

export default function Graph() {
  return (
    <ReactFlowProvider>
      <GraphInner />
    </ReactFlowProvider>
  );
}

function GraphInner() {
  const { state, clauses, conflicts, docMap } = useApp();
  const motionMode = useMotionMode();
  const { fitView } = useReactFlow();
  const [params, setParams] = useSearchParams();
  const focusParam = params.get('focus');
  const [nodeTypesOn, setNodeTypesOn] = useState<NodeType[]>(['regulation', 'amendment', 'circular', 'scheme', 'batch', 'conflict']);
  const [edgeTypesOn, setEdgeTypesOn] = useState<EdgeType[]>(['AMENDS', 'SUPERSEDES', 'CONTRADICTS', 'APPLIES_TO', 'REFERENCES', 'EXEMPTS']);
  const [asOf, setAsOf] = useState('');
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState<'amendment' | 'conflict' | 'none'>(focusParam?.startsWith('conflict:') ? 'conflict' : 'amendment');
  const [selectedId, setSelectedId] = useState<string | null>(focusParam ?? 'doc:REG-2021-v2');
  const [fullscreen, setFullscreen] = useState(false);

  const graph = useMemo(
    () =>
      buildGraph(
        { clauses, docs: state.documents, conflicts },
        { nodeTypes: nodeTypesOn, edgeTypes: edgeTypesOn, scheme: state.schemeFilter, asOf: asOf || null, search },
      ),
    [clauses, state.documents, conflicts, nodeTypesOn, edgeTypesOn, state.schemeFilter, asOf, search],
  );

  const highlight = useMemo(() => computeHighlight(selectedId, graph.edges, mode), [selectedId, graph.edges, mode]);

  const nodes: Node<GNodeData>[] = useMemo(
    () =>
      graph.nodes.map((n) => ({
        ...n,
        style: { width: NODE_SIZE[n.data.nodeType].w, height: NODE_SIZE[n.data.nodeType].h },
        data: { ...n.data, dimmed: highlight.nodeIds.size > 0 && !highlight.nodeIds.has(n.id) },
      })),
    [graph.nodes, highlight],
  );

  const edges: Edge<GEdgeData>[] = useMemo(
    () =>
      graph.edges.map((e) => {
        const on = highlight.edgeIds.has(e.id);
        const dim = highlight.edgeIds.size > 0 && !on;
        return {
          ...e,
          animated: on && mode !== 'none' && motionMode === 'full',
          style: {
            ...e.style,
            strokeWidth: on ? 3 : 1.5,
            opacity: dim ? 0.12 : 1,
            transition: 'stroke-width 180ms ease, opacity 180ms ease',
          },
          zIndex: on ? 5 : 0,
        };
      }),
    [graph.edges, highlight, mode, motionMode],
  );

  const selected = useMemo(() => graph.nodes.find((n) => n.id === selectedId) ?? null, [graph.nodes, selectedId]);
  const neighbours = useMemo(() => {
    if (!selected) return [];
    return graph.edges
      .filter((e) => e.source === selected.id || e.target === selected.id)
      .map((e) => {
        const otherId = e.source === selected.id ? e.target : e.source;
        const other = graph.nodes.find((n) => n.id === otherId);
        return other ? { edge: e, node: other, direction: e.source === selected.id ? 'out' : 'in' } : null;
      })
      .filter(Boolean) as { edge: Edge<GEdgeData>; node: Node<GNodeData>; direction: 'in' | 'out' }[];
  }, [selected, graph.edges, graph.nodes]);

  const fitted = useRef(false);
  useEffect(() => {
    if (!graph.nodes.length) return;
    const ids = highlight.nodeIds.size ? Array.from(highlight.nodeIds) : graph.nodes.map((n) => n.id);
    const run = (duration: number) => fitView({ nodes: ids.map((id) => ({ id })), padding: 0.32, duration, maxZoom: 1.05 });
    const t = setTimeout(() => {
      run(fitted.current ? 350 : 0);
      fitted.current = true;
    }, 140);
    // A second pass after node measurement guarantees the highlighted set is fully visible.
    const t2 = setTimeout(() => run(250), 650);
    return () => {
      clearTimeout(t);
      clearTimeout(t2);
    };
    // Re-fit when the graph itself changes (filters, search, temporal filter). Selection changes do not refit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graph, fitView]);

  const zoomToSelection = () => {
    const ids = highlight.nodeIds.size ? Array.from(highlight.nodeIds) : selectedId ? [selectedId] : [];
    if (ids.length) fitView({ nodes: ids.map((id) => ({ id })), padding: 0.3, duration: 400, maxZoom: 1.1 });
  };

  const onNodeClick = useCallback((_: unknown, node: Node) => {
    setSelectedId(node.id);
    const type = (node.data as GNodeData).nodeType;
    if (type === 'conflict') setMode('conflict');
    else if (type === 'clause' || type === 'regulation' || type === 'amendment' || type === 'circular') setMode('amendment');
    else setMode('none');
  }, []);

  const toggleNode = (t: NodeType) => setNodeTypesOn((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]));
  const toggleEdge = (t: EdgeType) => setEdgeTypesOn((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]));

  const selectedClauses = useMemo(() => {
    if (!selected) return [];
    const { nodeType, refId } = selected.data;
    if (nodeType === 'clause') return clauses.filter((c) => c.id === refId);
    if (nodeType === 'regulation' || nodeType === 'amendment' || nodeType === 'circular') return clauses.filter((c) => c.docId === refId);
    return [];
  }, [selected, clauses]);

  const selectedConflict = useMemo(() => {
    if (selected?.data.nodeType !== 'conflict') return null;
    return conflicts.find((c) => c.id === selected.data.refId) ?? null;
  }, [selected, conflicts]);

  const canvas = (
    <div className={cn('relative w-full overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900', fullscreen ? 'h-screen rounded-none border-0' : 'h-[620px]')}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={onNodeClick}
        onPaneClick={() => setSelectedId(null)}
        fitView
        fitViewOptions={{ padding: 0.18 }}
        minZoom={0.15}
        maxZoom={1.8}
        aria-label="Regulation knowledge graph"
      >
        <Background color="#cbd5e1" gap={20} size={1} />
        <Controls showInteractive={false} />
      </ReactFlow>
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-1.5">
        <Badge tone="neutral">{graph.totalNodes} nodes</Badge>
        <Badge tone="neutral">{graph.totalEdges} edges</Badge>
        {asOf && <Badge tone="indigo">as of {formatDate(asOf)}</Badge>}
        {highlight.nodeIds.size > 0 && <Badge tone="warning">{mode === 'amendment' ? 'amendment chain' : 'conflict path'} highlighted</Badge>}
      </div>
      <button
        onClick={() => setFullscreen((f) => !f)}
        className="absolute top-3 right-3 rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
        aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
      >
        {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
      </button>
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Knowledge Graph"
        icon={Network}
        description="Regulations, clauses, circulars, amendments, schemes, batches, eligibility conditions and conflicts. Turn on Clause level to see clause-to-clause relations."
        actions={
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-700" role="group" aria-label="Highlight mode">
              {(['amendment', 'conflict', 'none'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  aria-pressed={mode === m}
                  className={cn('rounded-md px-2 py-1 text-[11px] font-medium capitalize', mode === m ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400')}
                >
                  {m === 'none' ? 'No highlight' : `${m} path`}
                </button>
              ))}
            </div>
          </div>
        }
      />

      <Card className="mb-4">
        <CardBody className="space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[220px] flex-1">
              <label className="label" htmlFor="g-search">
                Search nodes
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                <Input id="g-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Document code, clause, threshold…" className="pl-8" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="g-asof">
                Temporal filter
              </label>
              <div className="flex gap-2">
                <Input id="g-asof" type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className="w-40" />
                {asOf && (
                  <Button variant="ghost" size="md" onClick={() => setAsOf('')}>
                    Clear
                  </Button>
                )}
              </div>
            </div>
            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                setSelectedId(null);
                setSearch('');
                setAsOf('');
                setParams({}, { replace: true });
              }}
            >
              Reset
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-slate-500 dark:text-slate-400">Nodes</span>
            {ALL_NODES.map((t) => (
              <button
                key={t}
                onClick={() => toggleNode(t)}
                aria-pressed={nodeTypesOn.includes(t)}
                className={cn('chip', nodeTypesOn.includes(t) ? 'border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200' : 'border-slate-200 bg-slate-50 text-slate-400 opacity-60 dark:border-slate-800 dark:bg-slate-900')}
              >
                <span className="h-2 w-2 rounded-full" style={{ background: NODE_COLOR[t] }} aria-hidden />
                {NODE_LABEL[t]}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-slate-500 dark:text-slate-400">Edges</span>
            {ALL_EDGES.map((t) => (
              <button
                key={t}
                onClick={() => toggleEdge(t)}
                aria-pressed={edgeTypesOn.includes(t)}
                className={cn('chip', edgeTypesOn.includes(t) ? 'border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200' : 'border-slate-200 bg-slate-50 text-slate-400 opacity-60 dark:border-slate-800 dark:bg-slate-900')}
              >
                <span className="h-0.5 w-3.5" style={{ background: EDGE_COLOR[t] }} aria-hidden />
                {t}
              </button>
            ))}
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        {fullscreen ? <div className="fixed inset-0 z-50">{canvas}</div> : canvas}

        <aside className="space-y-3">
          <Card>
            <CardHeader>
              <CardTitle>{selected ? selected.data.label : 'Select a node'}</CardTitle>
              {selected && (
                <button onClick={() => setSelectedId(null)} className="btn btn-ghost h-6 w-6 p-0" aria-label="Clear selection">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </CardHeader>
            <CardBody className="space-y-3 text-xs">
              {!selected && (
                <p className="muted">
                  Click a node to see its metadata, evidence and connected rules. The highlight follows amendment chains (AMENDS, SUPERSEDES, EXEMPTS) or conflict paths (CONTRADICTS).
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="xs" icon={Focus} onClick={zoomToSelection} disabled={!selectedId}>
                  Zoom to selection
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  icon={Scan}
                  onClick={() => {
                    setSelectedId(null);
                    setMode('none');
                    setTimeout(() => fitView({ padding: 0.15, duration: 400 }), 60);
                  }}
                >
                  Show whole graph
                </Button>
              </div>
              {selected && (
                <>
                  <p className="text-slate-600 dark:text-slate-300">{selected.data.sub}</p>
                  <dl className="divide-y divide-slate-100 dark:divide-slate-800">
                    {selected.data.meta.map((m) => (
                      <div key={m.k} className="flex gap-3 py-1.5">
                        <dt className="w-24 shrink-0 text-slate-400">{m.k}</dt>
                        <dd className="min-w-0 flex-1 text-slate-700 dark:text-slate-200">{m.v}</dd>
                      </div>
                    ))}
                  </dl>

                  {selectedConflict && (
                    <div className="rounded-lg border border-red-200 bg-red-50/50 p-2.5 dark:border-red-500/30 dark:bg-red-500/5">
                      <p className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-200">{selectedConflict.reason}</p>
                      <Link to={`/conflicts/${encodeURIComponent(selectedConflict.id)}`} className="link mt-1.5 block text-[11px]">
                        Open conflict detail
                      </Link>
                    </div>
                  )}

                  {selectedClauses.length > 0 && (
                    <div>
                      <p className="mb-1 font-medium text-slate-700 dark:text-slate-200">Evidence</p>
                      <ul className="space-y-1.5">
                        {selectedClauses.slice(0, 6).map((c) => (
                          <li key={c.id} className="rounded-md border border-slate-200 p-2 dark:border-slate-800">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[11px] font-semibold">{c.number}</span>
                              <Badge tone="neutral">{TOPIC_LABEL[c.topic]}</Badge>
                              {c.condition && <span className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">{formatCondition(c.condition)}</span>}
                            </div>
                            <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">{c.text}</p>
                            <Link to={`/library/${c.docId}?clause=${encodeURIComponent(c.id)}&page=${c.page}`} className="link mt-1 block text-[11px]">
                              Open in document viewer
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {(selected.data.nodeType === 'regulation' || selected.data.nodeType === 'amendment' || selected.data.nodeType === 'circular') && (
                    <Link to={`/library/${selected.data.refId}`} className="link block">
                      Open {docMap.get(selected.data.refId)?.code} in the library
                    </Link>
                  )}

                  <div>
                    <p className="mb-1 font-medium text-slate-700 dark:text-slate-200">Connected ({neighbours.length})</p>
                    <ul className="max-h-56 space-y-1 overflow-y-auto">
                      {neighbours.map(({ edge, node, direction }) => (
                        <li key={edge.id}>
                          <button onClick={() => setSelectedId(node.id)} className="flex w-full items-center gap-1.5 rounded px-1.5 py-1 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60">
                            <span className="h-0.5 w-3 shrink-0" style={{ background: EDGE_COLOR[edge.data?.edgeType as EdgeType] }} aria-hidden />
                            <span className="text-[10px] font-semibold" style={{ color: EDGE_COLOR[edge.data?.edgeType as EdgeType] }}>
                              {direction === 'out' ? '→' : '←'} {edge.data?.edgeType}
                            </span>
                            <span className="truncate text-[11px] text-slate-700 dark:text-slate-200">{node.data.label}</span>
                          </button>
                        </li>
                      ))}
                      {neighbours.length === 0 && <li className="muted">No visible connections with the current filters.</li>}
                    </ul>
                  </div>
                </>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Legend</CardTitle>
            </CardHeader>
            <CardBody className="space-y-2 text-[11px]">
              <div className="grid grid-cols-2 gap-1.5">
                {ALL_NODES.map((t) => (
                  <div key={t} className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: NODE_COLOR[t] }} aria-hidden />
                    <span className="text-slate-600 dark:text-slate-300">{NODE_LABEL[t]}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-slate-100 pt-2 dark:border-slate-800">
                <div className="grid grid-cols-2 gap-1.5">
                  {ALL_EDGES.map((t) => (
                    <div key={t} className="flex items-center gap-1.5">
                      <span className="h-0.5 w-4" style={{ background: EDGE_COLOR[t] }} aria-hidden />
                      <span className="text-slate-600 dark:text-slate-300">{t}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="border-t border-slate-100 pt-2 dark:border-slate-800">
                <p className="mb-1 text-slate-400">Status dots</p>
                <div className="flex flex-wrap gap-3">
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden /> active
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-slate-400" aria-hidden /> superseded
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden /> pending
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-red-500" aria-hidden /> conflict
                  </span>
                </div>
              </div>
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
