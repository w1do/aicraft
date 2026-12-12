import { useEffect } from 'react';
import { initAnalytics, type AnalyticsConfig } from '../../shared/lib/analytics';
import type { Locale } from '../../shared/lib/i18n';

export interface AnalyticsProps {
  config?: AnalyticsConfig | null;
  locale?: Locale;
}

export default function Analytics({ config = null }: AnalyticsProps) {
  useEffect(() => initAnalytics({ config }), [config]);
  return null;
}
