import type { SecurityItemData } from '../../entities/security-item/types';
import { t } from '../../lib/dictionary';
import type { Locale } from '../../lib/slots';

export function securityItems(locale: Locale): SecurityItemData[] {
  return [
    {
      icon: 'shield',
      title: t(locale, 'hub.security.rule.checks.title'),
      text: t(locale, 'hub.security.rule.checks.text'),
    },
    {
      icon: 'funnel',
      title: t(locale, 'hub.security.rule.wording.title'),
      text: t(locale, 'hub.security.rule.wording.text'),
    },
    {
      icon: 'document',
      title: t(locale, 'hub.security.rule.data.title'),
      text: t(locale, 'hub.security.rule.data.text'),
    },
    {
      icon: 'handover',
      title: t(locale, 'hub.security.rule.handover.title'),
      text: t(locale, 'hub.security.rule.handover.text'),
    },
  ];
}
