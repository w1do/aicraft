import { strings, type Locale, type ScenarioNodeKind } from '../../lib/client/i18n';
import { NODE_ACCENT } from './scenario';

/**
 * Упрощённый холст для мобильных (<768px): статичная вертикальная схема без
 * перетаскивания и соединений — та же логика сценария, но без React Flow.
 */
export interface DemoCanvasStaticProps {
  locale: Locale;
}

const ORDER: readonly ScenarioNodeKind[] = ['start', 'reply', 'capture', 'operator'];

function NodeCard({ kind, label, hint }: { kind: ScenarioNodeKind; label: string; hint: string }) {
  return (
    <div className="rounded-[calc(var(--radius,1rem)-0.5rem)] border border-[var(--border,#26263a)] bg-[var(--card,#0f0f18)] px-3 py-2.5">
      <span className="flex items-center gap-2 text-[11px] uppercase tracking-wide opacity-70">
        <span className={`h-1.5 w-1.5 rounded-full ${NODE_ACCENT[kind]}`} />
        {label}
      </span>
      <p className="mt-1 text-xs leading-snug opacity-55">{hint}</p>
    </div>
  );
}

function Connector({ label }: { label: string }) {
  return (
    <div className="ml-3 flex items-center gap-2 py-1.5 text-[10px] uppercase tracking-[0.14em] opacity-45">
      <span className="h-5 w-px bg-[var(--border,#26263a)]" />
      {label}
    </div>
  );
}

export default function DemoCanvasStatic({ locale }: DemoCanvasStaticProps) {
  const t = strings(locale).demo;

  return (
    <section
      aria-label={t.title}
      className="min-h-[440px] w-full rounded-[var(--radius,1rem)] border border-[var(--border,#26263a)] bg-[var(--card,#0f0f18)] p-4"
    >
      <ol className="flex flex-col">
        {ORDER.map((kind, index) => (
          <li key={kind}>
            <NodeCard kind={kind} label={t.nodes[kind]} hint={t.nodeHints[kind]} />
            {kind === 'reply' ? (
              <div className="mt-2 ml-3 border-l border-dashed border-[var(--border,#26263a)] pl-3">
                <span className="text-[10px] uppercase tracking-[0.14em] opacity-45">{t.legendContinue}</span>
                <div className="mt-1.5">
                  <NodeCard kind="fallback" label={t.nodes.fallback} hint={t.nodeHints.fallback} />
                </div>
              </div>
            ) : null}
            {index < ORDER.length - 1 ? <Connector label={t.legendWait} /> : null}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs opacity-50">{t.mobileHint}</p>
    </section>
  );
}
