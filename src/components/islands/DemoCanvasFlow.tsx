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
import flowStyles from '@xyflow/react/dist/style.css?inline';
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

/**
 * Стили React Flow приезжают строкой в этом же ленивом чанке и попадают в `<style>`,
 * а не отдельным `<link>`: 15 KB библиотечного CSS нужны только демо-холсту, и на первом
 * экране они зря блокировали рендер. Инжект идёт при вычислении модуля — до первого
 * рендера FlowInner, поэтому холст появляется уже в теме проекта: без вспышки и CLS.
 */
function injectFlowStyles(): void {
  if (typeof document === 'undefined') return;
  if (document.querySelector('style[data-flow-styles]')) return;
  const style = document.createElement('style');
  style.dataset['flowStyles'] = '';
  style.textContent = flowStyles + FLOW_OVERRIDES;
  document.head.append(style);
}

/**
 * Правки библиотечных контролов после её CSS (design.md D4, checklist 24–25):
 * кнопки зума — 44×44 с радиусом 12px, подпись React Flow — читаемая и кликабельная
 * на 44px по высоте без сдвига текста (padding + отрицательный margin), ссылка
 * остаётся: атрибуция — требование лицензии.
 */
const FLOW_OVERRIDES = `
.react-flow__controls {
  overflow: hidden;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-1);
}
.react-flow__controls-button {
  width: 2.75rem;
  height: 2.75rem;
  max-width: none;
  color: var(--ink);
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--line);
  border-radius: var(--radius-sm);
}
.react-flow__controls-button:last-child { border-bottom: 0; }
.react-flow__controls-button:hover { background: var(--paper-warm); }
.react-flow__controls-button svg { width: 1rem; height: 1rem; fill: var(--ink); }
.react-flow__attribution { padding: 0; background: var(--paper-soft); }
.react-flow__attribution a {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  margin: -0.75rem -0.5rem -0.75rem 0;
  padding-inline: 0.5rem;
  color: var(--ink-muted);
  font-size: var(--text-small);
}
`;

injectFlowStyles();

const LINE = 'var(--line-strong)';
const PRIMARY = 'var(--primary)';

/**
 * Тема React Flow под светлую рамку (design.md D2): библиотека читает цвета из
 * `--xy-*`, поэтому подменяем их токенами проекта вместо дефолтной серо-стальной
 * палитры. Хексов в исходнике нет — только переменные темы.
 */
const FLOW_THEME = [
  '[--xy-background-color:var(--paper)]',
  '[--xy-background-pattern-color:var(--line-strong)]',
  '[--xy-edge-stroke:var(--line-strong)]',
  '[--xy-edge-stroke-selected:var(--primary)]',
  '[--xy-connectionline-stroke:var(--primary)]',
  '[--xy-handle-background-color:var(--line-strong)]',
  '[--xy-handle-border-color:var(--paper)]',
  '[--xy-node-background-color:var(--paper)]',
  '[--xy-node-color:var(--ink)]',
  '[--xy-node-border:1px_solid_var(--line)]',
  '[--xy-controls-button-background-color:var(--paper)]',
  '[--xy-controls-button-background-color-hover:var(--paper-warm)]',
  '[--xy-controls-button-color:var(--ink)]',
  '[--xy-controls-button-color-hover:var(--ink)]',
  '[--xy-controls-button-border-color:var(--line)]',
  '[--xy-controls-box-shadow:var(--shadow-1)]',
  '[--xy-attribution-background-color:var(--paper-soft)]',
].join(' ');

function buildNodes(t: DemoStrings): ScenarioNode[] {
  return SCENARIO_NODES.map((spec) => ({
    id: spec.id,
    type: 'scenario',
    position: { x: spec.x, y: spec.y },
    data: { kind: spec.kind, label: t.nodes[spec.kind], hint: t.nodeHints[spec.kind] },
  }));
}

function edgeLook(kind: ScenarioEdgeKind): Pick<Edge, 'type' | 'animated' | 'style' | 'markerEnd'> {
  const color = kind === 'continue' ? PRIMARY : LINE;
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
      className={`w-[212px] rounded-sm border bg-paper px-3 py-2.5 text-left text-ink shadow-1 transition ${
        selected ? 'border-primary' : 'border-line'
      }`}
    >
      <Handle type="target" position={Position.Left} className="!h-2 !w-2 !border-0 !bg-line-strong" />
      <span className="flex items-center gap-2 text-sm uppercase tracking-wide text-ink-muted">
        <span className={`h-1.5 w-1.5 rounded-full ${NODE_ACCENT[data.kind]}`} />
        {data.label}
      </span>
      <p className="mt-1 text-sm leading-snug text-ink-muted">{data.hint}</p>
      <Handle type="source" position={Position.Right} className="!h-2 !w-2 !border-0 !bg-primary" />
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
      className={`flex h-[440px] w-full flex-col overflow-hidden rounded-md border border-line bg-paper ${FLOW_THEME}`}
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
        <span className="text-sm uppercase tracking-[0.14em] text-ink-muted">{t.paletteTitle}</span>
        {PALETTE_KINDS.map((kind) => (
          <button
            key={kind}
            type="button"
            onClick={() => addNode(kind)}
            className="inline-flex min-h-11 items-center rounded-pill border border-line-strong px-3 text-sm text-ink-muted transition hover:border-ink/25 hover:bg-paper-soft hover:text-ink"
          >
            + {t.nodes[kind]}
          </button>
        ))}
        <button
          type="button"
          onClick={reset}
          className="ml-auto inline-flex min-h-11 items-center rounded-pill border border-line-strong px-3 text-sm text-ink-muted transition hover:border-ink/25 hover:bg-paper-soft hover:text-ink"
        >
          ↺ {t.reset}
        </button>
      </div>

      <div ref={wrapper} className="min-h-0 w-full flex-1">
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
          <Background gap={22} size={1} color={LINE} />
          <Controls showInteractive={false} position="bottom-right" />
        </ReactFlow>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-line px-3 py-2 text-sm text-ink-muted">
        <div className="flex items-center gap-1" role="group" aria-label={t.hint}>
          {(['wait', 'continue'] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              aria-pressed={edgeKind === kind}
              onClick={() => setEdgeKind(kind)}
              className={`inline-flex min-h-11 items-center rounded-pill px-3 transition ${
                edgeKind === kind
                  ? 'bg-primary font-semibold text-primary-foreground'
                  : 'border border-line-strong hover:border-ink/25 hover:bg-paper-soft hover:text-ink'
              }`}
            >
              {kind === 'wait' ? t.legendWait : t.legendContinue}
            </button>
          ))}
        </div>
        <span className="ml-auto">{t.hint}</span>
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
