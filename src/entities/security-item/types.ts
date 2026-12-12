export type SecurityIcon = 'shield' | 'funnel' | 'lock' | 'handover';

export interface SecurityItemData {
  title: string;
  text: string;
  icon: SecurityIcon;
}
