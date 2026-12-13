import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { icons } from '../src/shared/ui/icon/icons.generated';
import type { DecorVariant } from '../src/shared/ui/section-decor/types';
import { securityItems } from '../src/widgets/security-section/items';
import { statCounters } from '../src/widgets/stats-section/counters';

const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const HUB_SECTIONS: [string, DecorVariant][] = [
  ['src/widgets/stats-section/StatsSection.astro', 'arcs'],
  ['src/widgets/problem-section/ProblemSection.astro', 'polka-dots'],
  ['src/widgets/channels-section/ChannelsSection.astro', 'circuit'],
  ['src/widgets/features-section/FeaturesSection.astro', 'hexagons'],
  ['src/widgets/steps-section/StepsSection.astro', 'grid-dots'],
  ['src/widgets/demo-section/DemoSection.astro', 'dots'],
  ['src/widgets/scenarios-section/ScenariosSection.astro', 'arcs'],
  ['src/widgets/niches-section/NichesSection.astro', 'polka-dots'],
  ['src/widgets/testimonials-section/TestimonialsSection.astro', 'circuit'],
  ['src/widgets/comparison-section/ComparisonSection.astro', 'hexagons'],
  ['src/widgets/pricing-section/PricingSection.astro', 'grid-dots'],
  ['src/widgets/security-section/SecuritySection.astro', 'dots'],
  ['src/widgets/guides-section/GuidesSection.astro', 'arcs'],
  ['src/widgets/prose-section/ProseSection.astro', 'polka-dots'],
  ['src/widgets/faq-section/FaqSection.astro', 'circuit'],
  ['src/widgets/cta-section/CtaSection.astro', 'hexagons'],
  ['src/widgets/lead-section/LeadSection.astro', 'grid-dots'],
];

const DECOR_DIR = new URL('../public/assets/decor/', import.meta.url);

describe('иконки на карточках хаба', () => {
  it('карточки без иконки не остаются', () => {
    const cards: [string, string][] = [
      ['src/widgets/stats-section/StatsSection.astro', 'icon={item.icon}'],
      ['src/widgets/problem-section/ProblemSection.astro', 'name="warning"'],
      ['src/widgets/testimonials-section/TestimonialsSection.astro', 'name="star"'],
      ['src/entities/plan-card/PlanCard.astro', 'name="tag"'],
      ['src/widgets/comparison-section/ComparisonSection.astro', 'cornerIcon="checklist"'],
    ];

    for (const [path, marker] of cards) expect(read(path), path).toContain(marker);
  });

  it('счётчик каталога и иконка идут парой', () => {
    const counters = statCounters({ features: 5, channels: 4, niches: 8, combos: 12, posts: 9 }, 'ru');

    expect(new Set(counters.map((item) => item.icon)).size).toBe(5);
    for (const counter of counters) expect(Object.keys(icons), counter.key).toContain(counter.icon);
  });

  it('правило безопасности получает свою иконку из набора', () => {
    for (const locale of ['ru', 'en'] as const) {
      const items = securityItems(locale);

      expect(new Set(items.map((item) => item.icon)).size).toBe(4);
      for (const item of items) expect(Object.keys(icons), item.icon).toContain(item.icon);
    }
  });

  it('каждая иконка в разметке есть в собранном наборе', () => {
    for (const dir of ['src/widgets', 'src/entities', 'src/shared/ui']) {
      const files = readdirSync(new URL(`../${dir}/`, import.meta.url), { recursive: true, encoding: 'utf8' })
        .filter((file) => file.endsWith('.astro'));

      for (const file of files) {
        const source = readFileSync(new URL(`../${dir}/${file}`, import.meta.url), 'utf8');
        for (const [, name] of source.matchAll(/<Icon\s+name="([a-z-]+)"/g)) {
          expect(Object.keys(icons), `${dir}/${file}: ${name}`).toContain(name);
        }
      }
    }
  });
});

describe('фон секций хаба', () => {
  it('у каждой секции хаба свой слой', () => {
    for (const [path, variant] of HUB_SECTIONS) {
      expect(read(path), path).toContain(`decor="${variant}"`);
    }
  });

  it('соседние секции не повторяют узор', () => {
    const variants = HUB_SECTIONS.map(([, variant]) => variant);

    for (let index = 1; index < variants.length; index += 1) {
      expect(variants[index], HUB_SECTIONS[index]?.[0]).not.toBe(variants[index - 1]);
    }
  });

  it('вариант слоя описан в SectionDecor и файл лежит на месте', () => {
    const source = read('src/shared/ui/section-decor/SectionDecor.astro');
    const files = readdirSync(DECOR_DIR);

    for (const variant of new Set(HUB_SECTIONS.map(([, item]) => item))) {
      expect(source, variant).toContain(`.decor--${variant} {`);
      expect(files, variant).toContain(`${variant}.svg`);
    }
  });

  it('слой декоративный: скрыт от скринридера, не ловит клики и не двигает макет', () => {
    const source = read('src/shared/ui/section-decor/SectionDecor.astro');

    expect(source).toContain('aria-hidden="true"');
    expect(source).toContain('pointer-events: none');
    expect(source).toContain('position: absolute');
    expect(source).toContain('z-index: -1');
  });

  it('файлы фона укладываются в 6 КБ каждый и 60 КБ вместе', () => {
    const sizes = readdirSync(DECOR_DIR).map((file) => statSync(new URL(file, DECOR_DIR)).size);

    expect(sizes.every((size) => size <= 6144)).toBe(true);
    expect(sizes.reduce((total, size) => total + size, 0)).toBeLessThanOrEqual(61440);
  });
});
