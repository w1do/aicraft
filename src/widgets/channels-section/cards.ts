import { t } from '../../lib/dictionary';
import type { Locale } from '../../lib/slots';
import type { ChannelSpan, ChannelStatus } from '../../entities/channel/types';

export interface ChannelBadge {
  label: string;
  variant: 'live' | 'soon';
}

export function channelBadge(locale: Locale, status: ChannelStatus): ChannelBadge | null {
  if (status === 'soon') return { label: t(locale, 'hub.channels.soon'), variant: 'soon' };
  return { label: t(locale, 'hub.channels.live'), variant: 'live' };
}

export function channelSpan(index: number, total: number): ChannelSpan {
  if (total === 1) return 'wide';
  return total > 2 && index === 0 ? 'wide' : 'half';
}
