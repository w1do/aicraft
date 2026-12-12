import { describe, expect, it } from 'vitest';
import { buildMeta, composeTitle, DEFAULT_SITE_NAME } from '../src/shared/seo/meta/meta';
import { DESCRIPTION, seoRecord } from './seo-fixtures';

const SITE = 'https://aicraft.agency';
const ctx = { siteUrl: SITE, path: '/assistant' };

describe('buildMeta', () => {
  it('строит абсолютный canonical из пути страницы', () => {
    const meta = buildMeta(seoRecord(), ctx);

    expect(meta.canonical).toBe('https://aicraft.agency/assistant');
    expect(meta.og.url).toBe(meta.canonical);
    expect(meta.og.type).toBe('website');
  });

  it('не дублирует бренд в title', () => {
    const meta = buildMeta(seoRecord({ seoTitle: `Конструктор ботов — ${DEFAULT_SITE_NAME}` }), ctx);
    expect(meta.title).toBe(`Конструктор ботов — ${DEFAULT_SITE_NAME}`);
  });

  it('дописывает бренд, только если заголовок остаётся коротким', () => {
    expect(buildMeta(seoRecord({ seoTitle: 'Боты без кода' }), ctx).title).toBe('Боты без кода — AiCRAFT');
    const long = 'Автоматизация переписки в мессенджерах, соцсетях и почте';
    expect(buildMeta(seoRecord({ seoTitle: long }), ctx).title).toBe(long);
  });

  it('берёт canonical из seo.canonical и делает его абсолютным', () => {
    const absolute = buildMeta(seoRecord({ canonical: 'https://aicraft.agency/assistant/telegram' }), ctx);
    const relative = buildMeta(seoRecord({ canonical: '/assistant/telegram' }), ctx);

    expect(absolute.canonical).toBe('https://aicraft.agency/assistant/telegram');
    expect(relative.canonical).toBe('https://aicraft.agency/assistant/telegram');
  });

  it('подставляет лид, если SEO-описание пустое', () => {
    const meta = buildMeta(seoRecord({ description: null, lead: DESCRIPTION }), ctx);
    expect(meta.description).toBe(DESCRIPTION);
    expect(meta.og.description).toBe(DESCRIPTION);
  });

  it('ставит noindex при is_index=false и при принудительном noindex', () => {
    expect(buildMeta(seoRecord({ isIndex: false }), ctx).robots).toBe('noindex, follow');
    expect(buildMeta(seoRecord(), { ...ctx, noindex: true }).robots).toBe('noindex, follow');
    expect(buildMeta(seoRecord(), ctx).robots).toBe('index, follow');
  });

  it('делает OG-картинку абсолютной и переносит alt', () => {
    const meta = buildMeta(seoRecord({ ogImage: '/media/cover.jpg', ogImageAlt: 'Обложка хаба' }), ctx);

    expect(meta.og.image).toBe('https://aicraft.agency/media/cover.jpg');
    expect(meta.og.imageAlt).toBe('Обложка хаба');
    expect(meta.twitter.image).toBe('https://aicraft.agency/media/cover.jpg');
    expect(meta.twitter.card).toBe('summary_large_image');
  });

  it('переводит локаль в формат Open Graph и перечисляет альтернативы', () => {
    const alternates = [
      { hreflang: 'ru', href: `${SITE}/assistant` },
      { hreflang: 'en', href: `${SITE}/en/assistant` },
      { hreflang: 'x-default', href: `${SITE}/assistant` },
    ];
    const meta = buildMeta(seoRecord({ type: 'post', isIndex: true }), { ...ctx, alternates });

    expect(meta.og.locale).toBe('ru_RU');
    expect(meta.og.localeAlternate).toEqual(['en_US']);
    expect(meta.og.type).toBe('article');
    expect(meta.alternates).toHaveLength(3);
  });

  it('строит EN-мету по локали записи', () => {
    const meta = buildMeta(seoRecord({ locale: 'en' }), { siteUrl: SITE, path: '/en/assistant' });
    expect(meta.og.locale).toBe('en_US');
    expect(meta.canonical).toBe('https://aicraft.agency/en/assistant');
  });
});

describe('composeTitle', () => {
  it('возвращает бренд для пустого заголовка', () => {
    expect(composeTitle('')).toBe(DEFAULT_SITE_NAME);
    expect(composeTitle(null)).toBe(DEFAULT_SITE_NAME);
  });
});
