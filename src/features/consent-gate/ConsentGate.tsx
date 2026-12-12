import { useEffect } from 'react';
import { initConsentGate, type AnalyticsConfig } from '../../shared/lib/analytics';

export interface ConsentGateProps {
  config?: AnalyticsConfig | null;
}

export default function ConsentGate({ config = null }: ConsentGateProps) {
  useEffect(() => initConsentGate(config), [config]);
  return null;
}
