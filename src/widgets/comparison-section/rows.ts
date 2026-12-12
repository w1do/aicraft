import type { ComparisonRowItem } from '../../entities/comparison-row/types';
import { t } from '../../lib/dictionary';
import type { Locale } from '../../lib/slots';

export function comparisonColumns(locale: Locale): string[] {
  return [
    t(locale, 'hub.comparison.column.assistant'),
    t(locale, 'hub.comparison.column.buttons'),
    t(locale, 'hub.comparison.column.autoreply'),
    t(locale, 'hub.comparison.column.operator'),
  ];
}

export function comparisonRows(locale: Locale): ComparisonRowItem[] {
  return [
    {
      criterion: t(locale, 'hub.comparison.row.answer'),
      values: [
        t(locale, 'hub.comparison.cell.answer.assistant'),
        t(locale, 'hub.comparison.cell.answer.buttons'),
        t(locale, 'hub.comparison.cell.answer.autoreply'),
        t(locale, 'hub.comparison.cell.answer.operator'),
      ],
    },
    {
      criterion: t(locale, 'hub.comparison.row.offscript'),
      values: [
        t(locale, 'hub.comparison.cell.offscript.assistant'),
        t(locale, 'hub.comparison.cell.offscript.buttons'),
        t(locale, 'hub.comparison.cell.offscript.autoreply'),
        t(locale, 'hub.comparison.cell.offscript.operator'),
      ],
    },
    {
      criterion: t(locale, 'hub.comparison.row.setup'),
      values: [
        t(locale, 'hub.comparison.cell.setup.assistant'),
        t(locale, 'hub.comparison.cell.setup.buttons'),
        t(locale, 'hub.comparison.cell.setup.autoreply'),
        t(locale, 'hub.comparison.cell.setup.operator'),
      ],
    },
  ];
}
