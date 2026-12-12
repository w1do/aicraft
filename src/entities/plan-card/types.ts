export type PlanPeriod = 'day' | 'month' | 'year';

export interface PlanCardItem {
  code: string;
  name: string;
  priceMinor: number;
  currency: string;
  period: PlanPeriod;
  features?: string[];
  href?: string | null;
}
