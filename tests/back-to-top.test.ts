import { describe, expect, it } from 'vitest';
import { topButtonVisible } from '../src/features/back-to-top/scroll';

describe('кнопка наверх', () => {
  it('появляется после двух экранов', () => {
    expect(topButtonVisible(1688, 844)).toBe(false);
    expect(topButtonVisible(1689, 844)).toBe(true);
  });

  it('не появляется без прокрутки', () => {
    expect(topButtonVisible(0, 844)).toBe(false);
    expect(topButtonVisible(400, 0)).toBe(false);
  });
});
