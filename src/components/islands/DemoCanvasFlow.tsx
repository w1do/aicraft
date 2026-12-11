import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useCallback, useMemo, useRef, useState, type CSSProperties } from 'react';
import { strings, type DemoStrings, type Locale, type ScenarioNodeKind } from '../../lib/client/i18n';
import { NODE_ACCENT, PALETTE_KINDS, SCENARIO_EDGES, SCENARIO_NODES, type ScenarioEdgeKind } from './scenario';

/**
 * Тяжёлая часть демо-холста: React Flow с перетаскиванием нод, мини-палитрой,
 * двумя типами связей и сбросом. Состояние целиком локальное, к API не обращаемся.
 * Загружается только на десктопе и только когда остров попал в кадр.
 */
export interface DemoCanvasFlowProps {
  locale: Locale;
}

interface ScenarioData extends Record<string, unknown> {
  kind: ScenarioNodeKind;
  label: string;
  hint: string;
}

type ScenarioNode = Node<ScenarioData>;

const BORDER = 'var(--border, #26263a)';
const PRIMARY = 'var(--primary, #7c5cff)';

function buildNodes(t: DemoStrings): ScenarioNode[] {
  return SCENARIO_NODES.map((spec) => ({
    id: spec.id,
    type: 'scenario',
    position: { x: spec.x, y: spec.y },
    data: { kind: spec.kind, label: t.nodes[spec.kind], hint: t.nodeHints[spec.kind] },
  }));
}

function edgeLook(kind: ScenarioEdgeKind): Pick<Edge, 'type' | 'animated' | 'style' | 'markerEnd'> {
  const color = kind === 'continue' ? PRIMARY : BORDER;
  const style: CSSProperties = { stroke: color, strokeWidth: 1.5 };
  if (kind === 'continue') style.strokeDasharray = '6 6';
  return {
    type: 'smoothstep',
    animated: kind === 'continue',
    style,
    markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16, color },
  };
}

function buildEdges(): Edge[] {
  return SCENARIO_EDGES.map((spec) => ({
    id: spec.id,
    source: spec.source,
    target: spec.target,
    ...edgeLook(spec.kind),
  }));
}

function ScenarioNodeView({ data, selected }: NodeProps<ScenarioNode>) {
  return (
    <div
      className={`w-[212px] rounded-[calc(var(--radius,1rem)-0.4rem)] border bg-[var(--card,#0f0f18)] px-3 py-2.5 text-left text-[var(--foreground,#f4f4f7)] shadow-lg transition ${
        selected ? 'border-[var(--primary,#7c5cff)]' : 'border-[var(--border,#26263a)]'
      }`}
    >
      <Handle type="target" position={Position.Left} className="!h-2 !w-2 !border-0 !bg-[var(--border,#26263a)]" />
      <span className="flex items-center gap-2 text-[11px] uppercase tracking-wide opacity-70">
        <span className={`h-1.5 w-1.5 rounded-full ${NODE_ACCENT[data.kind]}`} />
        {data.label}
      </span>
      <p className="mt-1 text-xs leading-snug opacity-55">{data.hint}</p>
      <Handle type="source" position={Position.Right} className="!h-2 !w-2 !border-0 !bg-[var(--primary,#7c5cff)]" />
    </div>
  );
}

const nodeTypes = { scenario: ScenarioNodeView };

function FlowInner({ locale }: DemoCanvasFlowProps) {
  const t = strings(locale).demo;
  const wrapper = useRef<HTMLDivElement>(null);
  const added = useRef(0);
  const { screenToFlowPosition } = useReactFlow();

  const initialNodes = useMemo(() => buildNodes(t), [t]);
  const [nodes, setNodes, onNodesChange] = useNodesState<ScenarioNode>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(buildEdges());
  const [edgeKind, setEdgeKind] = useState<ScenarioEdgeKind>('wait');

  const addNode = useCallback(
    (kind: ScenarioNodeKind) => {
      added.current += 1;
      const rect = wrapper.current?.getBoundingClientRect();
      const position = rect
        ? screenToFlowPosition({ x: rect.left + rect.width / 2, y: rect.top + Math.min(rect.height / 2, 260) })
        : { x: 120 + added.current * 24, y: 240 };
      setNodes((current) => [
        ...current,
        {
          id: `node-${Date.now().toString(36)}-${added.current}`,
          type: 'scenario',
          position,
          data: { kind, label: t.nodes[kind], hint: t.nodeHints[kind] },
        },
      ]);
    },
    [screenToFlowPosition, setNodes, t],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((current) => addEdge({ ...connection, ...edgeLook(edgeKind) }, current));
    },
    [edgeKind, setEdges],
  );

  const reset = useCallback(() => {
    setNodes(buildNodes(t));
    setEdges(buildEdges());
  }, [setEdges, setNodes, t]);

  return (
    <section
      aria-label={t.title}
      className="min-h-[440px] w-full overflow-hidden rounded-[var(--radius,1rem)] border border-[var(--border,#26263a)] bg-[var(--card,#0f0f18)]"
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border,#26263a)] p-3">
        <span className="text-[10px] uppercase tracking-[0.14em] opacity-45">{t.paletteTitle}</span>
        {PALETTE_KINDS.map((kind) => (
          <button
            key={kind}
            type="button"
            onClick={() => addNode(kind)}
            className="rounded-full border border-[var(--border,#26263a)] px-2.5 py-1 text-xs opacity-80 transition hover:border-[var(--primary,#7c5cff)] hover:opacity-100"
          >
            + {t.nodes[kind]}
          </button>
        ))}
        <button
          type="button"
          onClick={reset}
          className="ml-auto rounded-full border border-[var(--border,#26263a)] px-2.5 py-1 text-xs opacity-80 transition hover:border-[var(--primary,#7c5cff)] hover:opacity-100"
        >
          ↺ {t.reset}
        </button>
      </div>

      <div ref={wrapper} className="h-[360px] w-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          defaultEdgeOptions={{ type: 'smoothstep' }}
          fitView
          fitViewOptions={{ padding: 0.24 }}
          minZoom={0.4}
          maxZoom={1.4}
          className="h-full w-full"
        >
          <Background gap={22} size={1} color={BORDER} />
          <Controls showInteractive={false} position="bottom-right" />
        </ReactFlow>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border,#26263a)] p-3 text-[11px] opacity-70">
        <div className="flex items-center gap-1" role="group" aria-label={t.hint}>
          {(['wait', 'continue'] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              aria-pressed={edgeKind === kind}
              onClick={() => setEdgeKind(kind)}
              className={`rounded-full px-2.5 py-1 transition ${
                edgeKind === kind
                  ? 'bg-[var(--primary,#7c5cff)] font-semibold text-[var(--primary-foreground,#07070b)]'
                  : 'border border-[var(--border,#26263a)] opacity-80 hover:opacity-100'
              }`}
            >
              {kind === 'wait' ? t.legendWait : t.legendContinue}
            </button>
          ))}
        </div>
        <span className="ml-auto opacity-80">{t.hint}</span>
      </div>
    </section>
  );
}

export default function DemoCanvasFlow({ locale }: DemoCanvasFlowProps) {
  return (
    <ReactFlowProvider>
      <FlowInner locale={locale} />
    </ReactFlowProvider>
  );
}
