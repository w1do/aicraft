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
import { seoRecord } from './seo-fixtures';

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
    expect(jsonLd.headline).toBe('Конструктор ботов');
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
