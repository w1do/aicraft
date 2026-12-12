import { useEffect } from 'react';
import { initAnalytics, type AnalyticsConfig } from '../../shared/lib/analytics';
import type { Locale } from '../../shared/lib/i18n';

/**
 * Остров аналитики (client:idle): просмотр страницы, клики по [data-cta] и
 * первый фокус в форме. Счётчики Метрики и GA ставятся, если templates
 * передали config из серверного вызова GET /api/v1/analytics/config.
 */
export interface AnalyticsProps {
  config?: AnalyticsConfig | null;
  /** Локаль страницы: зарезервирована под события с языком. */
  locale?: Locale;
}

export default function Analytics({ config = null }: AnalyticsProps) {
  useEffect(() => initAnalytics({ config }), [config]);
  return null;
}
