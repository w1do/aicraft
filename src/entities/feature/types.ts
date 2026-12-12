export type FeatureIcon = 'channel' | 'step' | 'send' | 'attach' | 'document' | 'scenario' | 'lead' | 'clock';

export interface FeatureCardItem {
  title: string;
  text?: string | null;
  href?: string | null;
}
