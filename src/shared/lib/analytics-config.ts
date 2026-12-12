import type { AnalyticsConfig } from './analytics';

export function readAnalyticsConfig(
  doc: Document = document,
  selector = '[data-analytics-config]',
): AnalyticsConfig | null {
  const node = doc.querySelector(selector);
  if (!node?.textContent) return null;
  try {
    return JSON.parse(node.textContent) as AnalyticsConfig;
  } catch {
    return null;
  }
}
