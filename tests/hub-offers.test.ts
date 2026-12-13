import { describe, expect, it } from 'vitest';
import { ApiError } from '../src/lib/api/errors';
import { optionalList } from '../src/lib/content/optional';
import { planItems } from '../src/shared/lib/content/plans';
import { testimonialItems } from '../src/shared/lib/content/testimonials';
import { entry } from './seo-fixtures';

describe('карточки планов', () => {
  it('переводит поля платформы в карточку', () => {
    const cards = planItems([
      { code: 'year', name: 'Год', price_minor: 1990050, currency: 'RUB', interval: 'year', features: ['Документы'] },
    ]);

    expect(cards).toEqual([
      {
        code: 'year',
        name: 'Год',
        priceMinor: 1990050,
        currency: 'RUB',
        period: 'year',
        features: ['Документы'],
      },
    ]);
  });

  it('план без списка возможностей получает пустой список', () => {
    const [card] = planItems([{ code: 'month', name: 'Месяц', price_minor: 199000, currency: 'RUB', interval: 'month' }]);

    expect(card?.features).toEqual([]);
  });
});

describe('отзывы из коллекции', () => {
  const values = {
    locale: 'ru',
    author: 'Анна',
    role: 'Владелец салона',
    quote: 'Ассистент отвечает по прайсу и записывает клиентов, вечерние сообщения больше не теряются.',
    consent: true,
  };

  it('оставляет опубликованный отзыв своей локали с согласием', () => {
    const items = testimonialItems([entry('anna', values, { collection: 'testimonials' })], 'ru');

    expect(items).toEqual([
      {
        quote: values.quote,
        author: 'Анна',
        role: 'Владелец салона',
        source: null,
      },
    ]);
  });

  it('отбрасывает запись без согласия автора', () => {
    const items = testimonialItems([entry('anna', { ...values, consent: false }, { collection: 'testimonials' })], 'ru');

    expect(items).toEqual([]);
  });

  it('отбрасывает чужую локаль и черновик', () => {
    const items = testimonialItems(
      [
        entry('anna', values, { collection: 'testimonials' }),
        entry('john', { ...values, locale: 'en', author: 'John' }, { collection: 'testimonials' }),
        entry('draft', values, { collection: 'testimonials', status: 'draft' }),
      ],
      'ru',
    );

    expect(items.map((item) => item.author)).toEqual(['Анна']);
  });

  it('отбрасывает отзыв без автора или цитаты', () => {
    const items = testimonialItems(
      [
        entry('no-author', { ...values, author: '  ' }, { collection: 'testimonials' }),
        entry('no-quote', { ...values, quote: '' }, { collection: 'testimonials' }),
      ],
      'ru',
    );

    expect(items).toEqual([]);
  });

  it('читает ссылку на источник из строки и из поля link', () => {
    const items = testimonialItems(
      [
        entry('anna', { ...values, source: 'https://example.com/otzyv' }, { collection: 'testimonials' }),
        entry(
          'john',
          { ...values, source: { url: 'https://example.com/review', label: 'Отзыв' } },
          { collection: 'testimonials' },
        ),
      ],
      'ru',
    );

    expect(items.map((item) => item.source)).toEqual(['https://example.com/otzyv', 'https://example.com/review']);
  });
});

describe('необязательные списки хаба', () => {
  it('сбой платформы отдаёт пустой список', async () => {
    const items = await optionalList(() =>
      Promise.reject(new ApiError({ status: 503, code: 'service_unavailable', message: 'Платформа недоступна' })),
    );

    expect(items).toEqual([]);
  });

  it('успешный ответ отдаёт записи как есть', async () => {
    const items = await optionalList(() => Promise.resolve([{ code: 'month' }]));

    expect(items).toEqual([{ code: 'month' }]);
  });
});
