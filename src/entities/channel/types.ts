export type ChannelStatus = 'live' | 'soon';

export type ChannelTone = 'accent' | 'paper' | 'dark';

export type ChannelSpan = 'half' | 'wide';

export interface ChannelCardItem {
  slug: string;
  title: string;
  lead?: string | null;
  icon?: string | null;
  status: ChannelStatus;
  href: string;
}
