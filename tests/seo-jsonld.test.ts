import { describe, expect, it } from 'vitest';
import type { Company } from '../src/lib/api/types';
import {
  articleJsonLd,
  breadcrumbJsonLd,
  faqJsonLd,
  organizationJsonLd,
  serializeJsonLd,
  softwareApplicationJsonLd,
  websiteJsonLd,
} from '../src/shared/seo/json-ld/jsonld';
import { seoRecord, TITLE } from './seo-fixtures';

const SITE = 'https://aicraft.agency';
const ctx = { siteUrl: SITE, locale: 'ru' as const };

describe('organizationJsonLd', () => {
  it('без реквизитов отдаёт дефолтное имя и адрес сайта', () => {
    const jsonLd = organizationJsonLd(ctx);

    expect(jsonLd['@type']).toBe('Organization');
    expect(jsonLd.name).toBe('AiCRAFT');
    expect(jsonLd.url).toBe('https://aicraft.agency/');
    expect(jsonLd.contactPoint).toBeUndefined();
    expect(jsonLd.aggregateRating).toBeUndefined();
  });

  it('берёт имя и контакты из карточки компании', () => {
    const company = {
      short_name: 'ООО «Айкрафт»',
      full_name: null,
      email: 'hello@aicraft.agency',
      phone: '+7 495 000-00-00',
      legal_address: 'Москва',
      inn: '7707083893',
    } as unknown as Company;
    const jsonLd = organizationJsonLd({ ...ctx, company });

    expect(jsonLd.name).toBe('ООО «Айкрафт»');
    expect(jsonLd.contactPoint).toMatchObject({ email: 'hello@aicraft.agency', telephone: '+7 495 000-00-00' });
    expect(jsonLd.taxID).toBe('7707083893');
  });
});

describe('websiteJsonLd', () => {
  it('ссылается на Organization и локаль', () => {
    const jsonLd = websiteJsonLd(ctx);

    expect(jsonLd['@type']).toBe('WebSite');
    expect(jsonLd.inLanguage).toBe('ru');
    expect(jsonLd.publisher).toEqual({ '@id': 'https://aicraft.agency/#organization' });
    expect(jsonLd.potentialAction).toBeUndefined();
  });
});

const FORBIDDEN_TYPES = ['Offer', 'Review', 'AggregateRating'];

function typesIn(node: unknown, found: string[] = []): string[] {
  if (Array.isArray(node)) {
    for (const item of node) typesIn(item, found);
    return found;
  }
  if (!node || typeof node !== 'object') return found;
  for (const [key, value] of Object.entries(node)) {
    if (key === '@type') {
      if (typeof value === 'string') found.push(value);
      else if (Array.isArray(value)) found.push(...value.map(String));
      continue;
    }
    typesIn(value, found);
  }
  return found;
}

describe('разметка без торговых типов', () => {
  it('Organization не выводит пустые поля, когда карточка реквизитов пуста', () => {
    const empty = {
      short_name: null,
      full_name: null,
      email: '',
      phone: '   ',
      legal_address: null,
      inn: '',
    } as unknown as Company;
    const jsonLd = organizationJsonLd({ ...ctx, company: empty });

    expect(jsonLd.name).toBe('AiCRAFT');
    expect(jsonLd.contactPoint).toBeUndefined();
    expect(jsonLd.address).toBeUndefined();
    expect(jsonLd.taxID).toBeUndefined();
    expect(Object.values(jsonLd).some((value) => typeof value === 'string' && value.trim() === '')).toBe(false);
  });

  it('Offer, Review и AggregateRating не появляются ни в одном блоке страницы', () => {
    const record = seoRecord();
    const faq = faqJsonLd([
      { q: 'Нужен ли код?', a: 'Нет.' },
      { q: 'Есть ли пробный период?', a: 'Первый бот бесплатно.' },
    ]);
    const blocks = [
      organizationJsonLd(ctx),
      websiteJsonLd(ctx),
      breadcrumbJsonLd([{ name: 'Главная', path: '/assistant' }], ctx),
      faq,
      softwareApplicationJsonLd(record, { ...ctx, path: '/assistant' }),
      articleJsonLd(record, { ...ctx, path: '/assistant' }),
    ];
    const types = blocks.flatMap((block) => typesIn(block));

    expect(types.filter((type) => FORBIDDEN_TYPES.includes(type))).toEqual([]);
  });
});

describe('breadcrumbJsonLd', () => {
  it('нумерует пункты и делает адреса абсолютными', () => {
    const jsonLd = breadcrumbJsonLd(
      [
        { name: 'Главная', path: '/assistant' },
        { name: 'Telegram', path: '/assistant/telegram' },
      ],
      ctx,
    );

    expect(jsonLd?.['@type']).toBe('BreadcrumbList');
    expect(jsonLd?.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Главная', item: 'https://aicraft.agency/assistant' },
      { '@type': 'ListItem', position: 2, name: 'Telegram', item: 'https://aicraft.agency/assistant/telegram' },
    ]);
  });

  it('не строит пустой список', () => {
    expect(breadcrumbJsonLd([], ctx)).toBeNull();
  });
});

describe('faqJsonLd', () => {
  it('строит FAQPage при двух и более парах', () => {
    const jsonLd = faqJsonLd([
      { q: 'Нужен ли код?', a: 'Нет, **сценарии** собираются визуально.' },
      { q: 'Есть ли бесплатный план?', a: 'Да, [условия](https://aicraft.agency/plans).' },
    ]);

    expect(jsonLd?.['@type']).toBe('FAQPage');
    const entities = jsonLd?.mainEntity as Array<Record<string, unknown>>;
    expect(entities).toHaveLength(2);
    expect(entities[0]?.name).toBe('Нужен ли код?');
    expect((entities[0]?.acceptedAnswer as Record<string, unknown>).text).toBe('Нет, сценарии собираются визуально.');
  });

  it('не строит FAQPage для одной пары и пустых ответов', () => {
    expect(faqJsonLd([{ q: 'Один?', a: 'Ответ' }])).toBeNull();
    expect(
      faqJsonLd([
        { q: 'Первый?', a: '' },
        { q: 'Второй?', a: '   ' },
      ]),
    ).toBeNull();
  });
});

describe('articleJsonLd', () => {
  it('отдаёт BlogPosting с датами, картинкой и издателем', () => {
    const record = seoRecord({ type: 'post', translationGroup: 'hello', ogImage: '/media/post.jpg' });
    const jsonLd = articleJsonLd(record, { ...ctx, path: '/blog/guides/hello' });

    expect(jsonLd['@type']).toBe('BlogPosting');
    expect(jsonLd.headline).toBe(TITLE);
    expect(jsonLd.datePublished).toBe('2026-01-01T00:00:00+00:00');
    expect(jsonLd.dateModified).toBe('2026-01-02T00:00:00+00:00');
    expect(jsonLd.image).toBe('https://aicraft.agency/media/post.jpg');
    expect(jsonLd.mainEntityOfPage).toEqual({
      '@type': 'WebPage',
      '@id': 'https://aicraft.agency/blog/guides/hello',
    });
    expect(jsonLd.author).toMatchObject({ '@type': 'Organization', name: 'AiCRAFT' });
    expect(jsonLd.aggregateRating).toBeUndefined();
    expect(jsonLd.offers).toBeUndefined();
  });
});

describe('softwareApplicationJsonLd', () => {
  it('описывает хаб без цен и рейтингов', () => {
    const jsonLd = softwareApplicationJsonLd(seoRecord(), { ...ctx, path: '/assistant' });

    expect(jsonLd['@type']).toBe('SoftwareApplication');
    expect(jsonLd.url).toBe('https://aicraft.agency/assistant');
    expect(jsonLd.offers).toBeUndefined();
    expect(jsonLd.aggregateRating).toBeUndefined();
  });
});

describe('serializeJsonLd', () => {
  it('экранирует закрывающий script и HTML-сущности', () => {
    const text = serializeJsonLd({ name: '</script><img src=x>', note: 'a & b' });

    expect(text).not.toContain('</script>');
    expect(text).toContain('\\u003c/script\\u003e');
    expect(text).toContain('\\u0026');
  });
});
