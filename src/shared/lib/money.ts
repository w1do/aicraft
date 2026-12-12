export type MoneyLocale = 'ru' | 'en';

export function formatMoney(minor: number, currency: string, locale: MoneyLocale): string {
  const major = minor / 100;
  const code = currency.trim() || 'RUB';
  try {
    return new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'ru-RU', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: major % 1 === 0 ? 0 : 2,
    }).format(major);
  } catch {
    return `${major} ${code}`;
  }
}
