export interface ComboCardStep {
  index: number;
  text: string;
}

export interface ComboCardItem {
  slug: string;
  title: string;
  channel: string;
  niche: string;
  lead?: string | null;
  steps?: ComboCardStep[];
  href: string;
}
