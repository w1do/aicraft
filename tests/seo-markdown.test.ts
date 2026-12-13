import { describe, expect, it } from 'vitest';
import {
  markdownToPlainText,
  parseFaq,
  parseHeadings,
  parseList,
  renderMarkdown,
  slugifyHeading,
} from '../src/shared/lib/content/markdown';

describe('renderMarkdown', () => {
  it('вырезает script и обработчики событий', () => {
    const html = renderMarkdown('<script>alert(1)</script>\n\nТекст <img src=x onerror="alert(1)">');

    expect(html).not.toContain('<script');
    expect(html).not.toContain('onerror');
    expect(html).toContain('<img src="x"');
  });

  it('не оставляет javascript:-ссылок', () => {
    const html = renderMarkdown('[клик](javascript:alert(1))');
    expect(html).not.toContain('javascript:');
  });

  it('помечает внешние ссылки rel="noopener noreferrer"', () => {
    const html = renderMarkdown('[док](https://example.com/docs) и [свой](/assistant)');

    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toMatch(/<a href="\/assistant">свой<\/a>/);
  });

  it('не считает внешней ссылку на свой origin', () => {
    const html = renderMarkdown('[хаб](https://aicraft.agency/assistant)', { siteOrigin: 'https://aicraft.agency' });
    expect(html).not.toContain('rel=');
  });

  it('ставит id заголовкам h2 и различает повторы', () => {
    const html = renderMarkdown('## Как это работает\n\n## Как это работает\n\n### Подзаголовок');

    expect(html).toContain('<h2 id="kak-eto-rabotaet">');
    expect(html).toContain('<h2 id="kak-eto-rabotaet-2">');
    expect(html).toContain('<h3 id="podzagolovok">');
  });

  it('добавляет картинкам ленивую загрузку', () => {
    const html = renderMarkdown('![alt](/media/a.png)');
    expect(html).toContain('loading="lazy"');
  });

  it('возвращает пустую строку для пустого входа', () => {
    expect(renderMarkdown(null)).toBe('');
    expect(renderMarkdown('   ')).toBe('');
  });
});

describe('parseFaq', () => {
  it('разбирает вопросы и абзацы ответов', () => {
    const items = parseFaq(
      'Вступление\n\n### Нужен ли код?\n\nНет, всё визуально.\n\n### Бесплатно?\n\nЕсть пробный период.',
    );

    expect(items).toEqual([
      { q: 'Нужен ли код?', a: 'Нет, всё визуально.' },
      { q: 'Бесплатно?', a: 'Есть пробный период.' },
    ]);
  });

  it('склеивает многострочный ответ', () => {
    const items = parseFaq('### Вопрос?\n\nПервая строка.\n\nВторая строка.');
    expect(items[0]?.a).toBe('Первая строка.\n\nВторая строка.');
  });

  it('отдаёт пустой список без разметки', () => {
    expect(parseFaq('')).toEqual([]);
    expect(parseFaq('Текст без заголовков')).toEqual([]);
  });
});

describe('parseList', () => {
  it('разбирает маркированный список', () => {
    expect(parseList('- Быстрый запуск\n- Без кода\n* Третье')).toEqual(['Быстрый запуск', 'Без кода', 'Третье']);
  });

  it('разбирает нумерованный список и переносы строк', () => {
    expect(parseList('1. Подключите канал\n2. Опишите задачу\n   и запустите')).toEqual([
      'Подключите канал',
      'Опишите задачу и запустите',
    ]);
  });

  it('возвращает пустой список для пустого входа', () => {
    expect(parseList(null)).toEqual([]);
  });
});

describe('parseHeadings', () => {
  it('собирает h2–h6 с теми же id, что и рендер', () => {
    const markdown = '## Каналы\n\n### Telegram';
    const rendered = renderMarkdown(markdown);
    const headings = parseHeadings(markdown);

    expect(headings).toEqual([
      { depth: 2, id: 'kanaly', text: 'Каналы' },
      { depth: 3, id: 'telegram', text: 'Telegram' },
    ]);
    expect(rendered).toContain(`id="${headings[0]?.id}"`);
  });

  it('не берёт заголовки из блоков кода', () => {
    expect(parseHeadings('```\n## Не заголовок\n```\n\n## Заголовок')).toEqual([
      { depth: 2, id: 'zagolovok', text: 'Заголовок' },
    ]);
  });
});

describe('markdownToPlainText', () => {
  it('убирает разметку и ссылки', () => {
    expect(markdownToPlainText('## Текст с **жирным** и [ссылкой](https://x.test)')).toBe(
      'Текст с жирным и ссылкой',
    );
  });
});

describe('slugifyHeading', () => {
  it('транслитерирует кириллицу и схлопывает разделители', () => {
    expect(slugifyHeading('Как это работает?')).toBe('kak-eto-rabotaet');
    expect(slugifyHeading('!!!')).toBe('section');
  });
});
