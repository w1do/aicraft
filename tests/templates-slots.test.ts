import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { entry } from './seo-fixtures';
import { t } from '../src/lib/dictionary';
import {
  channelCard,
  channelCta,
  channelStatus,
  entryContent,
  hubTailTones,
  heroLead,
  nicheScenarios,
  parseBenefits,
  parseSteps,
  pageContent,
  postCard,
  postSections,
  problemItems,
  relatedPosts,
  splitBody,
  templateSections,
  visibleSections,
} from '../src/lib/slots';
import type { ContentPage, Post } from '../src/lib/api/types';

describe('разбор Markdown-полей записи', () => {
  it('делит преимущества на заголовок и пояснение', () => {
    const items = parseBenefits(
      '- **Отвечает по документам** — база знаний из PDF и DOCX.\n- **Заявки в Telegram** — карточка администраторам.',
    );

    expect(items).toEqual([
      { title: 'Отвечает по документам', text: 'база знаний из PDF и DOCX.' },
      { title: 'Заявки в Telegram', text: 'карточка администраторам.' },
    ]);
  });

  it('нумерует шаги по порядку и отбрасывает разметку', () => {
    const items = parseSteps('1. Загрузите документы\n2. Соберите **сценарий**');

    expect(items).toEqual([
      { index: 1, text: 'Загрузите документы' },
      { index: 2, text: 'Соберите сценарий' },
    ]);
  });

  it('вынимает сценарии ниши из списка', () => {
    const niche = entry('avtoservis', {
      locale: 'ru',
      scenarios: '- Запись на диагностику\n- Ответ по прайсу',
    });

    expect(nicheScenarios(niche)).toEqual(['Запись на диагностику', 'Ответ по прайсу']);
  });

  it('берёт первый H2 тела ниши и его абзац, тело без H2 карточку не даёт', () => {
    const niche = entry('salon', {
      locale: 'ru',
      body: 'Вводный абзац без заголовка.\n\n## Молчание в чате\n\nКлиент пишет вечером, **а** ответ приходит утром.\n\n## Второй раздел\n\nНе берётся.',
    });

    expect(problemItems([niche])).toEqual([
      { id: 1, title: 'Молчание в чате', text: 'Клиент пишет вечером, а ответ приходит утром.' },
    ]);
    expect(problemItems([entry('empty', { locale: 'ru' })])).toEqual([]);
  });

  it('собирает модель контента канала по ключам записи', () => {
    const channel = entry('telegram', {
      locale: 'ru',
      route_slug: 'telegram',
      translation_group: 'telegram',
      h1: 'Ассистент в Telegram',
      lead: 'Лид страницы',
      body: '## Что делает\n\nОтвечает клиентам.',
      benefits: '- **Быстро** — отвечает сразу.',
      steps: '1. Подключите бота',
      faq: '### Нужен ли программист?\n\nНет.',
      cover: { id: 1, url: '/media/telegram.jpg', alt: 'Telegram' },
      cta_text: 'Создать своего бота',
      channel_status: 'live',
    });

    expect(entryContent(channel)).toMatchObject({
      locale: 'ru',
      routeSlug: 'telegram',
      translationGroup: 'telegram',
      h1: 'Ассистент в Telegram',
      lead: 'Лид страницы',
      ctaText: 'Создать своего бота',
      benefits: [{ title: 'Быстро', text: 'отвечает сразу.' }],
      steps: [{ index: 1, text: 'Подключите бота' }],
      faq: [{ q: 'Нужен ли программист?', a: 'Нет.' }],
      cover: { id: 1, url: '/media/telegram.jpg', alt: 'Telegram' },
    });
  });

  it('подставляет текст CTA по умолчанию, когда поле пустое', () => {
    expect(entryContent(entry('max', { locale: 'ru' })).ctaText).toBe(t('ru', 'hub.cta.button'));
  });
});

describe('тело Markdown-страницы хаба', () => {
  it('делит лид, прозу, шаги и FAQ и не дублирует их в прозе', () => {
    const split = splitBody(
      [
        'Ассистент отвечает клиентам по базе знаний.',
        '',
        '## Что это',
        '',
        'Конструктор ИИ-ассистентов.',
        '',
        '## Как работает',
        '',
        '1. Регистрация.',
        '2. База знаний.',
        '',
        '## Частые вопросы',
        '',
        '### Нужен ли программист?',
        '',
        'Нет.',
      ].join('\n'),
    );

    expect(split.lead).toBe('Ассистент отвечает клиентам по базе знаний.');
    expect(split.prose).toContain('## Что это');
    expect(split.prose).not.toContain('Регистрация');
    expect(split.prose).not.toContain('Нужен ли программист');
    expect(split.steps).toEqual([
      { index: 1, text: 'Регистрация.' },
      { index: 2, text: 'База знаний.' },
    ]);
    expect(split.faq).toEqual([{ q: 'Нужен ли программист?', a: 'Нет.' }]);
  });

  it('берёт H1 из заголовка страницы CMS', () => {
    const page: ContentPage = {
      id: 28,
      title: 'ИИ-ассистент для бизнеса',
      slug: 'assistant',
      body: 'Первый абзац.\n\n## Раздел\n\nТекст.',
      locale: 'ru',
      status: 'published',
      published_at: null,
      is_index: true,
      path: '/docs/assistant',
      url: null,
      seo: null,
    };

    const content = pageContent(page);
    expect(content.h1).toBe('ИИ-ассистент для бизнеса');
    expect(content.lead).toBe('Первый абзац.');
    expect(content.body).toContain('## Раздел');
  });

  it('лид hero берёт первый абзац тела страницы', () => {
    const page: ContentPage = {
      id: 28,
      title: 'ИИ-ассистент для бизнеса',
      slug: 'assistant',
      body: '  ИИ-агенты для бизнеса: ассистент отвечает по базе знаний.  \n\n## Раздел\n\nТекст.',
      locale: 'ru',
      status: 'published',
      published_at: null,
      is_index: true,
      path: '/docs/assistant',
      url: null,
      seo: null,
    };

    expect(heroLead('ru', pageContent(page).lead)).toBe(
      'ИИ-агенты для бизнеса: ассистент отвечает по базе знаний.',
    );
  });

  it('пустой лид CMS уступает место строке словаря', () => {
    expect(heroLead('ru', '   ')).toBe(t('ru', 'hub.hero.subtitle'));
    expect(heroLead('en', null)).toBe(t('en', 'hub.hero.subtitle'));
  });

  it('шаги раздела не теряются из-за абзаца после списка', () => {
    const split = splitBody(
      ['## Как работает', '', '1. Регистрация.', '2. База знаний.', '', 'Дальше — рассылки по базе.'].join('\n'),
    );

    expect(split.steps).toEqual([
      { index: 1, text: 'Регистрация.' },
      { index: 2, text: 'База знаний.' },
    ]);
    expect(split.prose).toBe('Дальше — рассылки по базе.');
  });
});

describe('статус канала и CTA', () => {
  it('soon даёт лист ожидания, live — регистрацию', () => {
    const soon = entry('max', { locale: 'ru', channel_status: 'soon' });
    const live = entry('telegram', { locale: 'ru', channel_status: 'live' });

    expect(channelStatus(soon)).toBe('soon');
    expect(channelCta(soon)).toBe('waitlist');
    expect(channelCta(live)).toBe('register');
  });

  it('карточка канала берёт иконку и слаг маршрута, а не слаг CMS', () => {
    const card = channelCard(
      entry('avito-entry', {
        locale: 'ru',
        route_slug: 'avito',
        channel_status: 'soon',
        icon: 'avito',
        lead: 'Канал в разработке.',
      }),
    );

    expect(card).toMatchObject({ slug: 'avito', icon: 'avito', status: 'soon', cta: 'waitlist', lead: 'Канал в разработке.' });
  });
});

describe('секции шаблонов', () => {
  it('пропускает секцию, к которой нет данных', () => {
    const sections = visibleSections('channel', {
      breadcrumbs: [],
      hero: { h1: 'Ассистент' },
      body: '## Раздел',
      benefits: [],
      steps: undefined,
      faq: [],
      cta: null,
      lead: true,
    }).map((spec) => spec.section);

    expect(sections).toEqual(['hero', 'body', 'lead']);
  });

  it('держит фиксированный порядок секций из реестра', () => {
    const order = templateSections('hub').map((spec) => spec.section);

    expect(order).toEqual([
      'hero',
      'stats',
      'problem',
      'channels',
      'features',
      'steps',
      'demo',
      'scenarios',
      'niches',
      'testimonials',
      'comparison',
      'pricing',
      'security',
      'guides',
      'about',
      'faq',
      'cta',
      'lead',
    ]);
  });

  it('держит 16 безусловных секций хаба', () => {
    const order = templateSections('hub')
      .filter((spec) => !spec.conditional)
      .map((spec) => spec.section);

    expect(order).toEqual([
      'hero',
      'stats',
      'problem',
      'channels',
      'features',
      'steps',
      'demo',
      'scenarios',
      'niches',
      'comparison',
      'security',
      'guides',
      'about',
      'faq',
      'cta',
      'lead',
    ]);
  });

  it('показывает условные секции на своих местах только при данных', () => {
    const data = Object.fromEntries(templateSections('hub').map((spec) => [spec.section, 'секция']));
    const visible = visibleSections('hub', { ...data, testimonials: [{}], pricing: [{}] }).map(
      (spec) => spec.section,
    );

    expect(visible.slice(visible.indexOf('niches'), visible.indexOf('security'))).toEqual([
      'niches',
      'testimonials',
      'comparison',
      'pricing',
    ]);
    expect(visible).toHaveLength(18);
  });

  it('убирает условные секции без данных', () => {
    const data = Object.fromEntries(templateSections('hub').map((spec) => [spec.section, 'секция']));
    const visible = visibleSections('hub', { ...data, testimonials: [], pricing: [] }).map((spec) => spec.section);

    expect(visible).toHaveLength(16);
    expect(visible).not.toContain('testimonials');
    expect(visible).not.toContain('pricing');
  });

  it('разметка хаба собирает виджеты реестра в том же порядке', () => {
    const source = readFileSync(new URL('../src/components/templates/LandingHub.astro', import.meta.url), 'utf8');
    const markup = source.replace(/^---[\s\S]*?---/, '');
    const components = [...markup.matchAll(/<([A-Z][A-Za-z0-9]*)/g)].flatMap((match) => (match[1] ? [match[1]] : []));
    const expected = templateSections('hub').map((spec) => spec.component.slice(spec.component.lastIndexOf('/') + 1));

    expect(components).toEqual(expected);
  });

  it('каждая секция реестра указывает компонент и поля API', () => {
    for (const template of ['hub', 'channel', 'niche', 'cross', 'feature'] as const) {
      for (const spec of templateSections(template)) {
        expect(/^(?:widgets|features|entities|shared)\//.test(spec.component)).toBe(true);
        expect(Array.isArray(spec.fields)).toBe(true);
      }
    }
  });

  it('чередует тоны хвоста: проза и FAQ не встают одной полосой', () => {
    expect(hubTailTones({ guides: true, about: true })).toEqual({ about: 'panel', faq: 'page' });
    expect(hubTailTones({ guides: false, about: true })).toEqual({ about: 'page', faq: 'panel' });
    expect(hubTailTones({ guides: true, about: false })).toEqual({ about: 'panel', faq: 'panel' });
    expect(hubTailTones({ guides: false, about: false })).toEqual({ about: 'page', faq: 'page' });
  });
});

describe('пост блога', () => {
  const post: Post = {
    id: 122,
    title: 'Как собирать заявки',
    slug: 'kak-sobirat-zayavki',
    body: null,
    locale: 'ru',
    translation_group: null,
    status: 'published',
    scheduled_at: null,
    published_at: '2026-01-01T00:00:00+00:00',
    is_index: true,
    is_featured: false,
    primary_category_id: 26,
    path: '/posts/guides/kak-sobirat-zayavki',
    url: null,
    blocks: [
      { id: 'b1', title: 'Что считаем заявкой', markdown: 'Заявка — это конкретика.' },
      {
        id: 'b2',
        title: 'Частые вопросы',
        markdown: '### Нужен ли программист?\n\nНет.\n\n### Куда приходят заявки?\n\nВ Telegram.',
      },
    ],
    categories: [26],
    tags: ['Telegram'],
    seo: null,
    cover: null,
    banner: null,
  };

  it('выносит FAQ последним блоком и оставляет секции с якорями', () => {
    const { sections, faq } = postSections(post);

    expect(sections.map((section) => section.title)).toEqual(['Что считаем заявкой']);
    expect(sections[0]?.id).toMatch(/^section-/);
    expect(faq).toEqual([
      { q: 'Нужен ли программист?', a: 'Нет.' },
      { q: 'Куда приходят заявки?', a: 'В Telegram.' },
    ]);
  });

  it('связанные — посты той же рубрики, кроме текущего', () => {
    const sibling: Post = { ...post, id: 123, slug: 'sosed', primary_category_id: 26 };
    const other: Post = { ...post, id: 124, slug: 'chuzhoy', primary_category_id: 27 };

    expect(relatedPosts([post, sibling, other], post).map((item) => item.slug)).toEqual(['sosed']);
  });

  it('обрезает лид карточки по границе слова, не длиннее 240 знаков', () => {
    const words = Array.from({ length: 80 }, (_, index) => `слово${index + 1}`);
    const source = words.join(' ');
    const long: Post = { ...post, blocks: [{ id: 'b1', title: 'Лид', markdown: source }] };
    const lead = postCard(long).lead;

    expect(lead.length).toBeLessThanOrEqual(240);
    expect(lead.endsWith('…')).toBe(true);
    expect(source.startsWith(lead.slice(0, -1))).toBe(true);
    expect(source[lead.length - 1]).toBe(' ');
  });

  it('короткий лид оставляет как есть, без многоточия', () => {
    expect(postCard(post).lead).toBe('Заявка — это конкретика.');
  });
});
