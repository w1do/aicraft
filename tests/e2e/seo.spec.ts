import { expect, test, type APIRequestContext } from '@playwright/test';
import { APP_ORIGIN } from './config';
import { flushAppCaches, resetMock } from './harness';

const HUB_SECTIONS = [
  ['hero', 'Конструктор ИИ-ассистентов: загрузите документы, соберите сценарий на холсте'],
  ['stats', 'Возможности, каналы и ниши собраны в одном конструкторе'],
  ['problem', 'вопрос повторяется десятый раз'],
  ['channels', 'Отвечает клиентам в вашем боте и передаёт заявки администратору'],
  ['features', 'Загрузите PDF, DOCX или таблицу'],
  ['steps', 'От регистрации до запуска в Telegram: документы, сценарий, тест-чат'],
  ['demo', 'Перетаскивайте блоки и соединяйте шаги'],
  ['demo', 'Соберите сценарий бота онлайн на холсте'],
  ['scenarios', 'Связки собраны из каналов и ниш каталога'],
  ['niches', 'Ассистент не привязан к отрасли, но в типовых нишах сценарии похожи'],
  ['comparison', 'Сравниваем по работе, а не по обещаниям'],
  ['security', 'Что попадает в базу знаний, по каким документам строится ответ'],
  ['guides', 'Статьи о базе знаний, цене запуска'],
  ['about', 'Ассистент отвечает по вашим документам, собирает заявки'],
  ['section-faq', 'Первый бот бесплатно, дальше — по тарифу.'],
  ['cta', 'ИИ-агенты для бизнеса собираются в панели assist.w1do.ru'],
  ['lead', 'Достаточно одного контакта: телефон, email или Telegram'],
] as const;

const FORBIDDEN_TYPES = ['Offer', 'Review', 'AggregateRating'];
const EXPECTED_TYPES = ['Organization', 'WebSite', 'SoftwareApplication', 'FAQPage'];

function headingLevels(html: string): number[] {
  return [...html.matchAll(/<h([1-6])[\s>]/g)].map((match) => Number(match[1]));
}

function jsonLdBlocks(html: string): Record<string, unknown>[] {
  return [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(
    (match) => JSON.parse(match[1] ?? '{}') as Record<string, unknown>,
  );
}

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

function metaContent(html: string, attribute: 'name' | 'property', key: string): string | null {
  const match = new RegExp(`<meta ${attribute}="${key}" content="([^"]*)"`).exec(html);
  return match ? (match[1] ?? null) : null;
}

async function rawHtml(request: APIRequestContext, path: string): Promise<string> {
  const response = await request.get(`${APP_ORIGIN}${path}`);
  expect(response.status(), `GET ${path}`).toBe(200);
  return response.text();
}

test.describe('исходник хаба без JavaScript', () => {
  test.beforeEach(async ({ request }) => {
    await resetMock(request);
    await flushAppCaches(request);
  });

  test('один H1 и тексты всех 16 секций', async ({ request }) => {
    const html = await rawHtml(request, '/assistant');

    expect(headingLevels(html).filter((level) => level === 1)).toHaveLength(1);
    expect(html).toContain('<h1 class="hero__title"');

    for (const [id, fragment] of HUB_SECTIONS) {
      expect(html, `секция ${id}`).toContain(`<section id="${id}"`);
      expect(html, `текст секции ${id}`).toContain(fragment);
    }
  });

  test('вопросы и ответы FAQ, навигация и разметка в исходнике', async ({ request }) => {
    const html = await rawHtml(request, '/assistant');

    expect(html).toContain('Сколько стоит?');
    expect(html).toContain('Нужен ли программист?');
    for (const href of ['/assistant#channels', '/assistant#niches', '/blog']) {
      expect(html, `ссылка ${href}`).toContain(`href="${href}"`);
    }
    expect(html).toContain('application/ld+json');
    expect(html.split('FAQPage').length - 1).toBe(1);
    expect(html).not.toContain('BreadcrumbList');
  });

  test('иерархия заголовков на обеих локалях без пропусков', async ({ request }) => {
    for (const path of ['/assistant', '/en/assistant']) {
      const levels = headingLevels(await rawHtml(request, path));
      expect(levels.length, path).toBeGreaterThan(10);
      expect(levels[0], path).toBe(1);
      expect(levels.filter((level) => level === 1), path).toHaveLength(1);
      const jumps = levels.filter((level, index) => index > 0 && level > (levels[index - 1] ?? 1) + 1);
      expect(jumps, path).toEqual([]);
    }
  });
});

test.describe('разметка и head хаба', () => {
  test.beforeEach(async ({ request }) => {
    await resetMock(request);
    await flushAppCaches(request);
  });

  test('JSON-LD: четыре типа, без крошек и торговых типов', async ({ request }) => {
    for (const path of ['/assistant', '/en/assistant']) {
      const blocks = jsonLdBlocks(await rawHtml(request, path));
      const types = blocks.flatMap((block) => typesIn(block));

      for (const type of EXPECTED_TYPES) expect(types, `${path} ${type}`).toContain(type);
      for (const type of FORBIDDEN_TYPES) expect(types, `${path} ${type}`).not.toContain(type);
      expect(types).not.toContain('BreadcrumbList');
    }
  });

  test('Organization без пустых полей и без реквизитов из карточки', async ({ request }) => {
    const blocks = jsonLdBlocks(await rawHtml(request, '/assistant'));
    const organization = blocks.find((block) => block['@type'] === 'Organization');

    expect(organization).toBeDefined();
    expect(organization?.name).toBe('AiCRAFT');
    expect(organization?.url).toBe('https://aicraft.agency/');
    const empty = Object.entries(organization ?? {}).filter(
      ([, value]) => typeof value === 'string' && value.trim() === '',
    );
    expect(empty).toEqual([]);
  });

  test('title и description в границах, canonical, robots, hreflang, OG 1200×630', async ({ request }) => {
    const pages = [
      { path: '/assistant', canonical: 'https://aicraft.agency/assistant', locale: 'ru' },
      { path: '/en/assistant', canonical: 'https://aicraft.agency/en/assistant', locale: 'en' },
    ];

    for (const page of pages) {
      const html = await rawHtml(request, page.path);
      const title = /<title>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? '';
      const description = metaContent(html, 'name', 'description') ?? '';

      expect(title.length, `${page.path} title`).toBeGreaterThanOrEqual(50);
      expect(title.length, `${page.path} title`).toBeLessThanOrEqual(60);
      expect(description.length, `${page.path} description`).toBeGreaterThanOrEqual(140);
      expect(description.length, `${page.path} description`).toBeLessThanOrEqual(160);

      expect(html).toContain(`<html lang="${page.locale}"`);
      expect(html).toContain(`<link rel="canonical" href="${page.canonical}"`);
      expect(metaContent(html, 'name', 'robots') ?? '').toMatch(/^index,\s*follow$/);
      expect(metaContent(html, 'name', 'twitter:card')).toBe('summary_large_image');

      for (const hreflang of ['ru', 'en', 'x-default']) {
        expect(html, `${page.path} hreflang ${hreflang}`).toContain(`hreflang="${hreflang}"`);
      }

      expect(metaContent(html, 'property', 'og:image') ?? '').toContain('/e2e/og.png');
      expect(metaContent(html, 'property', 'og:image:width')).toBe('1200');
      expect(metaContent(html, 'property', 'og:image:height')).toBe('630');
      expect(metaContent(html, 'property', 'og:image:type')).toBe('image/png');
    }
  });
});

test.describe('карта сайта и robots', () => {
  test('адрес хаба есть в обеих картах, robots ссылается на карту', async ({ request }) => {
    const ru = await rawHtml(request, '/sitemap-ru.xml');
    const en = await rawHtml(request, '/sitemap-en.xml');
    const index = await rawHtml(request, '/sitemap.xml');
    const robots = await rawHtml(request, '/robots.txt');

    expect(ru).toContain('<loc>https://aicraft.agency/assistant</loc>');
    expect(en).toContain('<loc>https://aicraft.agency/en/assistant</loc>');
    expect(index).toContain('<loc>https://aicraft.agency/sitemap-ru.xml</loc>');
    expect(index).toContain('<loc>https://aicraft.agency/sitemap-en.xml</loc>');
    expect(robots).toContain('Sitemap: https://aicraft.agency/sitemap.xml');
  });
});
