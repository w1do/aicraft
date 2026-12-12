import { describe, expect, it } from 'vitest';
import { keepHyphenCompounds } from '../src/shared/lib/typography';

const wrapped = (word: string): string => `<span class="whitespace-nowrap">${word}</span>`;

describe('заголовки без разрыва составных слов', () => {
  it('держит вместе слова с коротким первым словом', () => {
    expect(keepHyphenCompounds('Разработка ИИ-ботов: ассистент')).toBe(
      `Разработка ${wrapped('ИИ-ботов')}: ассистент`,
    );
    expect(keepHyphenCompounds('Бот-автоответчик или ИИ-ассистент')).toBe(
      `${wrapped('Бот-автоответчик')} или ${wrapped('ИИ-ассистент')}`,
    );
    expect(keepHyphenCompounds('How to make an AI-assistant')).toBe(
      `How to make an ${wrapped('AI-assistant')}`,
    );
  });

  it('не трогает длинное первое слово и текст без дефиса', () => {
    expect(keepHyphenCompounds('Автоответчик-опрос')).toBe('Автоответчик-опрос');
    expect(keepHyphenCompounds('Как внедрить чат-бота в свой бизнес')).toBe(
      `Как внедрить ${wrapped('чат-бота')} в свой бизнес`,
    );
    expect(keepHyphenCompounds('Разбор трёх подходов')).toBe('Разбор трёх подходов');
  });

  it('не выходит за границы слова', () => {
    expect(keepHyphenCompounds('псевдо-ИИ-ассистент')).toBe('псевдо-ИИ-ассистент');
    expect(keepHyphenCompounds('ИИ-ассистент-помощник')).toBe(wrapped('ИИ-ассистент-помощник'));
  });

  it('экранирует разметку в тексте заголовка', () => {
    expect(keepHyphenCompounds('<b>ИИ-бот</b> & Co')).toBe(
      `&lt;b&gt;${wrapped('ИИ-бот')}&lt;/b&gt; &amp; Co`,
    );
  });
});
