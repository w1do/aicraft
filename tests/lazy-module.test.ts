// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { lazyModule } from '../src/shared/lib/lazy-module';

function page(markup: string): Document {
  const doc = document.implementation.createHTMLDocument('test');
  doc.body.innerHTML = markup;
  return doc;
}

const TRIGGER = '<button type="button" data-register-source="hero">Создать</button>';

describe('ленивый модуль', () => {
  it('при загрузке страницы код не грузится', async () => {
    const load = vi.fn(async () => ({ ready: true }));
    lazyModule(load, page(TRIGGER), '[data-register-source]');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(load).not.toHaveBeenCalled();
  });

  it('наведение на триггер грузит код, монтирования нет', async () => {
    const load = vi.fn(async () => ({ ready: true }));
    const doc = page(TRIGGER);
    lazyModule(load, doc, '[data-register-source]');

    doc.querySelector('button')?.dispatchEvent(new Event('pointerenter', { bubbles: false }));
    await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(1));
  });

  it('события мимо триггера прогрев не запускают', async () => {
    const load = vi.fn(async () => ({ ready: true }));
    const doc = page('<button type="button" data-other>Другая</button>');
    lazyModule(load, doc, '[data-register-source]');

    doc.querySelector('button')?.dispatchEvent(new Event('focusin', { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(load).not.toHaveBeenCalled();
  });

  it('прогрев и клик используют одну загрузку', async () => {
    const load = vi.fn(async () => ({ ready: true }));
    const doc = page(TRIGGER);
    const module_ = lazyModule(load, doc, '[data-register-source]');

    doc.querySelector('button')?.dispatchEvent(new Event('touchstart', { bubbles: true }));
    await module_.load();
    doc.querySelector('button')?.dispatchEvent(new Event('pointerenter', { bubbles: false }));
    await module_.load();

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('после отказа следующий запрос грузит заново', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('404')).mockResolvedValue({ ready: true });
    const module_ = lazyModule(load, page(TRIGGER), '[data-register-source]');

    await expect(module_.load()).rejects.toThrow('404');
    await expect(module_.load()).resolves.toEqual({ ready: true });
    expect(load).toHaveBeenCalledTimes(2);
  });
});
