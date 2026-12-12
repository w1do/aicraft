import { describe, expect, it } from 'vitest';
import { entry } from './seo-fixtures';
import { channelCards, featureCards } from '../src/lib/slots';
import { channelBadge, channelSpan } from '../src/widgets/channels-section/cards';
import { featureIcon } from '../src/widgets/features-section/icons';
import { stepCards } from '../src/widgets/steps-section/steps';

describe('карточки каналов', () => {
  it('бейдж «Скоро» только у канала в разработке', () => {
    expect(channelBadge('ru', 'soon')).toEqual({ label: 'Скоро', variant: 'soon' });
    expect(channelBadge('en', 'soon')).toEqual({ label: 'Soon', variant: 'soon' });
    expect(channelBadge('ru', 'live')).toEqual({ label: 'Работает', variant: 'live' });
  });

  it('первый канал занимает широкую плитку, остальные делят ряд', () => {
    expect(channelSpan(0, 3)).toBe('wide');
    expect(channelSpan(1, 3)).toBe('half');
    expect(channelSpan(0, 2)).toBe('half');
    expect(channelSpan(0, 1)).toBe('wide');
  });

  it('работающие каналы идут раньше тех, что в разработке', () => {
    const cards = channelCards([
      entry('avito', { locale: 'ru', channel_status: 'soon' }),
      entry('telegram', { locale: 'ru', channel_status: 'live' }),
      entry('max', { locale: 'ru', channel_status: 'soon' }),
    ]);

    expect(cards.map((card) => card.slug)).toEqual(['telegram', 'avito', 'max']);
  });
});

describe('карточки возможностей', () => {
  const entries = [0, 1, 2, 3, 4, 5, 6, 7].map((position) =>
    entry(
      `feature-${position}`,
      { locale: 'ru', route_slug: `feature-${position}`, lead: '**Лид** с разметкой.', icon: 'leads' },
      { collection: 'features', id: position + 1, position },
    ),
  );

  it('берёт шесть карточек по ручной сортировке CMS', () => {
    const cards = featureCards([...entries].reverse());

    expect(cards.map((card) => card.slug)).toEqual([
      'feature-0',
      'feature-1',
      'feature-2',
      'feature-3',
      'feature-4',
      'feature-5',
    ]);
  });

  it('лид очищается от разметки, иконка остаётся ключом CMS', () => {
    const [card] = featureCards(entries);

    expect(card).toMatchObject({ lead: 'Лид с разметкой.', icon: 'leads' });
  });

  const PRODUCTION = [
    { slug: 'baza-znaniy', icon: 'knowledge-base' },
    { slug: 'sbor-zayavok', icon: 'leads' },
    { slug: 'konstruktor-scenariev', icon: 'scenarios' },
    { slug: 'kvalifikaciya-lidov', icon: 'leads' },
    { slug: 'peredacha-menedzheru', icon: 'leads' },
    { slug: 'rabota-24-7', icon: null },
  ];

  it('шесть записей прод-набора дают шесть разных иконок', () => {
    const icons = PRODUCTION.map((item) => featureIcon(item.slug, item.icon));

    expect(icons).toHaveLength(6);
    expect(new Set(icons).size).toBe(6);
  });

  it('иконка выбирается по слагу, ключ CMS — запасной', () => {
    expect(featureIcon('peredacha-menedzheru', 'leads')).toBe('handover');
    expect(featureIcon('kvalifikaciya-lidov', 'leads')).toBe('funnel');
    expect(featureIcon('baza-znaniy', null)).toBe('document');
    expect(featureIcon('new-record', 'leads')).toBe('lead');
    expect(featureIcon('new-record', null)).toBe('clock');
  });
});

describe('карточки шагов', () => {
  const items = [
    { index: 1, text: 'Регистрация. Кнопка открывает панель assist.w1do.ru.' },
    { index: 2, text: 'База знаний. Загружаете документы.' },
    { index: 3, text: 'Сценарий. Собираете ветки на холсте.' },
    { index: 4, text: 'Проверка. Тест-чат прогоняет диалог.' },
    { index: 5, text: 'Запуск. Подключаете бота к Telegram.' },
    { index: 6, text: 'Лишний шаг.' },
  ];

  it('оставляет пять шагов и делит текст на заголовок и пояснение', () => {
    const cards = stepCards(items);

    expect(cards).toHaveLength(5);
    expect(cards[0]).toEqual({
      index: 1,
      title: 'Регистрация',
      text: 'Кнопка открывает панель assist.w1do.ru.',
    });
    expect(cards[4]?.title).toBe('Запуск');
  });

  it('шаг без второго предложения остаётся одним заголовком', () => {
    expect(stepCards([{ index: 1, text: 'Подключите канал' }])).toEqual([
      { index: 1, title: 'Подключите канал', text: '' },
    ]);
  });
});
