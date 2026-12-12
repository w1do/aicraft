import { describe, expect, it } from 'vitest';
import { formatMoney } from '../src/shared/lib/money';

const plain = (value: string): string => value.replace(/[\u00a0\u202f]/g, ' ');

describe('деньги в минорных единицах', () => {
  it('печатает целую цену без копеек', () => {
    expect(plain(formatMoney(199000, 'RUB', 'ru'))).toBe('1 990 ₽');
    expect(plain(formatMoney(199000, 'RUB', 'en'))).toBe('RUB 1,990');
  });

  it('печатает дробную цену двумя знаками', () => {
    expect(plain(formatMoney(1990050, 'RUB', 'ru'))).toBe('19 900,50 ₽');
    expect(plain(formatMoney(1990050, 'RUB', 'en'))).toBe('RUB 19,900.50');
  });

  it('печатает ноль и пустую валюту как рубли', () => {
    expect(plain(formatMoney(0, 'RUB', 'ru'))).toBe('0 ₽');
    expect(plain(formatMoney(0, '', 'ru'))).toBe('0 ₽');
  });

  it('не падает на неизвестной валюте', () => {
    expect(formatMoney(1500, 'RUBX', 'ru')).toBe('15 RUBX');
  });
});
