import type { Plan } from '../api/types';

export type PlanPeriod = Plan['interval'];

export interface PlanItem {
  code: string;
  name: string;
  priceMinor: number;
  currency: string;
  period: PlanPeriod;
  features: string[];
}

export function planItems(plans: Plan[]): PlanItem[] {
  return plans.map((plan) => ({
    code: plan.code,
    name: plan.name,
    priceMinor: plan.price_minor,
    currency: plan.currency,
    period: plan.interval,
    features: plan.features ?? [],
  }));
}
