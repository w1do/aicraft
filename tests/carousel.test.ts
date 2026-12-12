import { describe, expect, it } from 'vitest';
import { carouselIndex, nextIndex, swipeStep } from '../src/shared/ui/carousel/carousel';

describe('carouselIndex', () => {
  it('считает индекс по прокрутке шага и округляет к ближайшему слайду', () => {
    expect(carouselIndex(0, 320, 4)).toBe(0);
    expect(carouselIndex(250, 320, 4)).toBe(1);
    expect(carouselIndex(640, 320, 4)).toBe(2);
  });

  it('не выходит за край ленты и переживает нулевой шаг', () => {
    expect(carouselIndex(-120, 320, 4)).toBe(0);
    expect(carouselIndex(5000, 320, 4)).toBe(3);
    expect(carouselIndex(640, 0, 4)).toBe(0);
    expect(carouselIndex(640, 320, 0)).toBe(0);
  });
});

describe('nextIndex', () => {
  it('листает по кругу', () => {
    expect(nextIndex(0, 3)).toBe(1);
    expect(nextIndex(1, 3)).toBe(2);
    expect(nextIndex(2, 3)).toBe(0);
  });

  it('на пустой ленте остаётся на первом слайде', () => {
    expect(nextIndex(4, 0)).toBe(0);
  });
});

describe('swipeStep', () => {
  it('порог отделяет жест от случайного сдвига', () => {
    expect(swipeStep(12, 40)).toBe(0);
    expect(swipeStep(-12, 40)).toBe(0);
    expect(swipeStep(40, 40)).toBe(-1);
    expect(swipeStep(-40, 40)).toBe(1);
  });

  it('влево — следующий слайд, вправо — предыдущий', () => {
    expect(swipeStep(-180, 40)).toBe(1);
    expect(swipeStep(180, 40)).toBe(-1);
  });
});
