import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { strings, type Locale } from '../../shared/lib/i18n';
import { DemoSkeleton } from '../../shared/ui/skeleton/DemoSkeleton';

/**
 * Ленивая обёртка холста: код демо грузится, только когда блок подходит к кадру
 * (IntersectionObserver с запасом 300px), до этого — заглушка той же высоты.
 * Подключать на страницах стоит именно её: `client:visible` на самой обёртке
 * уже не нужен.
 */
const DemoCanvas = lazy(() => import('./DemoCanvas'));

export interface DemoCanvasLazyProps {
  locale: Locale;
}

export default function DemoCanvasLazy({ locale }: DemoCanvasLazyProps) {
  const t = strings(locale).demo;
  const holder = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = holder.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '300px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={holder} className="w-full">
      {visible ? (
        <Suspense fallback={<DemoSkeleton label={t.loading} />}>
          <DemoCanvas locale={locale} />
        </Suspense>
      ) : (
        <DemoSkeleton label={t.loading} />
      )}
    </div>
  );
}
