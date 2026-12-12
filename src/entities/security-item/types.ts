export type SecurityIcon = 'shield' | 'funnel' | 'document' | 'handover';

export interface SecurityItemData {
  title: string;
  text: string;
  icon: SecurityIcon;
}
