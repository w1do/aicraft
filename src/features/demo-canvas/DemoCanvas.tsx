import { Suspense, lazy, useEffect, useState } from 'react';
import { strings, type Locale } from '../../shared/lib/i18n';
import DemoCanvasStatic from './DemoCanvasStatic';
import { DemoSkeleton } from '../../shared/ui/skeleton/DemoSkeleton';

/**
 * Демо-холст конструктора. На десктопе лениво поднимает React Flow,
 * на узких экранах остаётся статичная схема: тяжёлая библиотека на мобильных
 * не загружается вовсе.
 */
const DemoCanvasFlow = lazy(() => import('./DemoCanvasFlow'));

export interface DemoCanvasProps {
  locale: Locale;
}

type Mode = 'flow' | 'static' | null;

export default function DemoCanvas({ locale }: DemoCanvasProps) {
  const t = strings(locale).demo;
  // null — до первого эффекта: сервер и гидрирование показывают заглушку той же высоты.
  const [mode, setMode] = useState<Mode>(null);

  useEffect(() => {
    const query = window.matchMedia('(min-width: 768px)');
    const apply = (): void => setMode(query.matches ? 'flow' : 'static');
    apply();
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, []);

  if (mode === null) return <DemoSkeleton label={t.loading} />;

  if (mode === 'static') return <DemoCanvasStatic locale={locale} />;

  return (
    <Suspense fallback={<DemoSkeleton label={t.loading} />}>
      <DemoCanvasFlow locale={locale} />
    </Suspense>
  );
}
