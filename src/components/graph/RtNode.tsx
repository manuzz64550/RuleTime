import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { NODE_COLOR, type GNodeData } from '../../services/reasoning/graph';
import { cn } from '../../lib/utils';

const STATUS_DOT: Record<GNodeData['status'], string> = {
  active: 'bg-emerald-500',
  superseded: 'bg-slate-400',
  pending: 'bg-amber-500',
  conflict: 'bg-red-500',
  neutral: 'bg-indigo-400',
};

export type RtNodeType = Node<GNodeData, 'rt'>;

export function RtNode({ data, selected }: NodeProps<RtNodeType>) {
  const color = NODE_COLOR[data.nodeType];
  return (
    <div
      className={cn(
        'relative h-full w-full overflow-hidden rounded-lg border bg-white px-2.5 py-1.5 shadow-xs transition-[opacity,border-color,box-shadow] duration-200 dark:bg-slate-900',
        selected ? 'border-indigo-500 ring-2 ring-indigo-500/30' : 'border-slate-200 dark:border-slate-700',
        data.dimmed ? 'opacity-20' : 'opacity-100',
      )}
      style={{ borderLeftWidth: 4, borderLeftColor: color }}
    >
      <Handle type="target" position={Position.Left} className="!h-2 !w-2 !border-0 !bg-slate-300 dark:!bg-slate-600" />
      <div className="flex items-center gap-1.5">
        <span className={cn('h-2 w-2 shrink-0 rounded-full', STATUS_DOT[data.status])} aria-hidden />
        <span className="truncate text-[11px] font-semibold text-slate-900 dark:text-white">{data.label}</span>
      </div>
      <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-500 dark:text-slate-400">{data.sub}</p>
      <Handle type="source" position={Position.Right} className="!h-2 !w-2 !border-0 !bg-slate-300 dark:!bg-slate-600" />
    </div>
  );
}

export const nodeTypes = { rt: RtNode };
