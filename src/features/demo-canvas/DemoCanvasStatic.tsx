import { strings, type Locale, type ScenarioNodeKind } from '../../shared/lib/i18n';
import { NODE_ACCENT } from '../../entities/demo-node/scenario';

/**
 * Упрощённый холст для мобильных (<768px): статичная вертикальная схема без
 * перетаскивания и соединений — та же логика сценария, но без React Flow.
 * Кадр тот же, что у десктопного холста: радиус 12, граница --line, заливка --tint.
 */
export interface DemoCanvasStaticProps {
  locale: Locale;
}

const ORDER: readonly ScenarioNodeKind[] = ['start', 'reply', 'capture', 'operator'];

function NodeCard({ kind, label, hint }: { kind: ScenarioNodeKind; label: string; hint: string }) {
  return (
    <div className="rounded-sm border border-line bg-paper px-3 py-2">
      <span className="flex items-center gap-2 text-sm uppercase tracking-wide text-ink-muted">
        <span className={`h-1.5 w-1.5 rounded-full ${NODE_ACCENT[kind]}`} />
        {label}
      </span>
      <p className="mt-1 text-sm leading-snug text-ink-muted">{hint}</p>
    </div>
  );
}

function Connector({ label }: { label: string }) {
  return (
    <div className="ml-3 flex items-center gap-2 py-1 text-sm uppercase tracking-[0.14em] text-ink-muted">
      <span className="h-5 w-px bg-line-strong" />
      {label}
    </div>
  );
}

export default function DemoCanvasStatic({ locale }: DemoCanvasStaticProps) {
  const t = strings(locale).demo;

  return (
    <section
      aria-label={t.title}
      tabIndex={0}
      className="h-[440px] w-full overflow-y-auto overscroll-contain rounded-sm border border-line bg-tint p-3"
    >
      <ol className="flex flex-col">
        {ORDER.map((kind, index) => (
          <li key={kind}>
            <NodeCard kind={kind} label={t.nodes[kind]} hint={t.nodeHints[kind]} />
            {kind === 'reply' ? (
              <div className="mt-2 ml-3 border-l border-dashed border-line-strong pl-3">
                <span className="text-sm uppercase tracking-[0.14em] text-ink-muted">{t.legendContinue}</span>
                <div className="mt-1">
                  <NodeCard kind="fallback" label={t.nodes.fallback} hint={t.nodeHints.fallback} />
                </div>
              </div>
            ) : null}
            {index < ORDER.length - 1 ? <Connector label={t.legendWait} /> : null}
          </li>
        ))}
      </ol>
      <p className="mt-2 text-sm leading-snug text-ink-muted">{t.mobileHint}</p>
    </section>
  );
}
