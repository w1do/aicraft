import { describe, expect, it } from 'vitest';
import { entry } from './seo-fixtures';
import { channelCards, comboCards, featureCards, nicheCards } from '../src/lib/slots';
import { icons as iconFiles } from '../src/shared/ui/icon/icons.generated';
import { channelBadge, channelSpan } from '../src/widgets/channels-section/cards';
import { comparisonColumns, comparisonRows } from '../src/widgets/comparison-section/rows';
import { featureIcon } from '../src/widgets/features-section/icons';
import { nicheIcon } from '../src/widgets/niches-section/icons';
import { securityItems } from '../src/widgets/security-section/items';
import { comboTabs } from '../src/widgets/scenarios-section/groups';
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

describe('карточки связок', () => {
  const NICHES = [
    'avtoservis',
    'kliniki',
    'salony-krasoty',
    'nedvizhimost',
    'onlayn-shkoly',
    'restorany-dostavka',
    'fitnes',
    'yuristy-konsalting',
    'lishnyaya',
  ];

  const entries = NICHES.map((niche, index) =>
    entry(
      `telegram-${niche}`,
      { channel: 'telegram', niche, lead: '**Лид** с разметкой.' },
      { collection: 'combos', id: 100 + index, position: index },
    ),
  );

  it('берёт восемь связок по ручной сортировке CMS', () => {
    const cards = comboCards([...entries].reverse());

    expect(cards).toHaveLength(8);
    expect(cards.map((card) => card.slug)).toEqual(
      NICHES.slice(0, 8).map((niche) => `telegram-${niche}`),
    );
    expect(cards[0]).toMatchObject({ channel: 'telegram', niche: 'avtoservis', lead: 'Лид с разметкой.' });
  });

  it('при одинаковом position порядок задаёт номер записи', () => {
    const cards = comboCards([
      entry('telegram-vtoroy', { channel: 'telegram', niche: 'fitnes' }, { collection: 'combos', id: 12 }),
      entry('telegram-pervyy', { channel: 'telegram', niche: 'kliniki' }, { collection: 'combos', id: 11 }),
    ]);

    expect(cards.map((card) => card.slug)).toEqual(['telegram-pervyy', 'telegram-vtoroy']);
  });
});

describe('табы связок', () => {
  const card = (slug: string, niche: string, channel = 'telegram') => ({
    slug,
    title: `Связка ${slug}`,
    channel,
    niche,
    href: `/assistant/${channel}/${niche}`,
  });

  it('группирует связки по нише, порядок — по первому появлению', () => {
    const tabs = comboTabs(
      [card('telegram-kliniki', 'kliniki'), card('telegram-fitnes', 'fitnes'), card('max-kliniki', 'kliniki', 'max')],
      { kliniki: 'Клиники', fitnes: 'Фитнес' },
    );

    expect(tabs.map((tab) => [tab.id, tab.label, tab.items.length])).toEqual([
      ['kliniki', 'Клиники', 2],
      ['fitnes', 'Фитнес', 1],
    ]);
  });

  it('без подписи ниши в табе остаётся слаг, канал — только у одной группы', () => {
    const tabs = comboTabs([card('telegram-kliniki', 'kliniki'), card('max-kliniki', 'kliniki', 'max')], {});

    expect(tabs[0]).toMatchObject({ id: 'kliniki', label: 'kliniki', channel: null });
    expect(comboTabs([card('telegram-kliniki', 'kliniki')], {})[0]?.channel).toBe('telegram');
  });
});

describe('карточки ниш', () => {
  const entries = ['kliniki', 'salony-krasoty', 'avtoservis', 'nedvizhimost', 'onlayn-shkoly', 'restorany-dostavka', 'fitnes', 'yuristy-konsalting', 'lishnyaya'].map(
    (slug, index) =>
      entry(
        slug,
        { lead: 'Лид ниши.', scenarios: '- **Запись** — слоты в диалоге.' },
        { collection: 'niches', id: 500 + 8 - index, position: index },
      ),
  );

  it('берёт восемь ниш по position, а не по порядку ответа API', () => {
    const cards = nicheCards([...entries].reverse());

    expect(cards.map((card) => card.slug)).toEqual([
      'kliniki',
      'salony-krasoty',
      'avtoservis',
      'nedvizhimost',
      'onlayn-shkoly',
      'restorany-dostavka',
      'fitnes',
      'yuristy-konsalting',
    ]);
    expect(cards[0]).toMatchObject({ lead: 'Лид ниши.', scenarios: ['Запись — слоты в диалоге.'] });
  });

  const PRODUCTION = [
    'avtoservis',
    'salony-krasoty',
    'kliniki',
    'nedvizhimost',
    'onlayn-shkoly',
    'restorany-dostavka',
    'fitnes',
    'yuristy-konsalting',
  ];

  it('восемь ниш прод-набора получают восемь разных иконок', () => {
    const icons = PRODUCTION.map((slug) => nicheIcon(slug, null));

    expect(icons).toHaveLength(8);
    expect(new Set(icons).size).toBe(8);
  });

  it('у каждой иконки ниши есть файл на складе', () => {
    for (const slug of PRODUCTION) {
      expect(Object.keys(iconFiles)).toContain(nicheIcon(slug, null));
    }
  });

  it('иконка выбирается по слагу, ключ CMS — запасной', () => {
    expect(nicheIcon('kliniki', null)).toBe('stethoscope');
    expect(nicheIcon('yuristy-konsalting', null)).toBe('contract');
    expect(nicheIcon('new-niche', 'law')).toBe('contract');
    expect(nicheIcon('new-niche', 'unknown')).toBe('channel');
    expect(nicheIcon('new-niche', null)).toBe('channel');
  });
});

describe('сравнение подходов', () => {
  it('четыре колонки и столько же значений в каждой строке', () => {
    for (const locale of ['ru', 'en'] as const) {
      const columns = comparisonColumns(locale);

      expect(columns).toHaveLength(4);
      for (const row of comparisonRows(locale)) {
        expect(row.values, row.criterion).toHaveLength(columns.length);
        expect(row.criterion.trim()).not.toBe('');
      }
    }
  });

  it('ни одной цифры без источника', () => {
    for (const locale of ['ru', 'en'] as const) {
      for (const row of comparisonRows(locale)) {
        for (const value of row.values) {
          expect(value, `${locale} ${row.criterion}`).not.toMatch(/\d/);
        }
      }
    }
  });
});

describe('правила безопасности', () => {
  it('четыре правила с иконками из набора', () => {
    for (const locale of ['ru', 'en'] as const) {
      const items = securityItems(locale);

      expect(items).toHaveLength(4);
      expect(new Set(items.map((item) => item.icon)).size).toBe(4);
      for (const item of items) {
        expect(item.title.trim()).not.toBe('');
        expect(item.text.trim()).not.toBe('');
        expect(Object.keys(iconFiles)).toContain(item.icon);
      }
    }
  });

  it('тест-чат отмечен галочкой, а не щитом', () => {
    for (const locale of ['ru', 'en'] as const) {
      expect(securityItems(locale)[0]).toMatchObject({ icon: 'check' });
    }
  });

  it('не обещает сертификаций, аудитов и хранения персональных данных', () => {
    for (const item of securityItems('ru')) {
      expect(item.text).not.toMatch(/сертифик|аудит|152-ФЗ|шифр/i);
    }
  });
});
