import { describe, expect, it, vi } from 'vitest';
import { reportSeoIssues, validateSeo } from '../src/shared/seo/validate/validate';
import { DESCRIPTION, seoRecord } from './seo-fixtures';

describe('validateSeo', () => {
  it('пропускает запись с title, description и OG-картинкой', () => {
    const result = validateSeo(seoRecord());

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  it('считает ошибками пустые title, description и OG-картинку', () => {
    const result = validateSeo(seoRecord({ title: '', seoTitle: null, description: null, ogImage: null }));

    expect(result.valid).toBe(false);
    expect(result.errors.map((issue) => issue.field)).toEqual(['title', 'description', 'ogImage']);
  });

  it('предупреждает о длине title и description, не блокируя запись', () => {
    const longTitle = validateSeo(seoRecord({ seoTitle: 'т'.repeat(61) }));
    const shortDescription = validateSeo(seoRecord({ description: 'коротко' }));
    const longDescription = validateSeo(seoRecord({ description: 'д'.repeat(161) }));

    expect(longTitle.valid).toBe(true);
    expect(longTitle.warnings[0]?.field).toBe('title');
    expect(shortDescription.warnings[0]?.field).toBe('description');
    expect(longDescription.warnings[0]?.field).toBe('description');
  });

  it('не предупреждает на границах 60 и 70–160', () => {
    const result = validateSeo(
      seoRecord({ seoTitle: 'т'.repeat(60), description: `${DESCRIPTION.slice(0, 70)}` }),
    );
    expect(result.warnings).toEqual([]);
  });
});

describe('reportSeoIssues', () => {
  it('пишет в лог тип, слаг и поля, но не секреты', () => {
    const warn = vi.fn();
    const record = seoRecord({ slug: 'telegram', description: null, ogImage: null });

    reportSeoIssues(record, undefined, { warn });

    expect(warn).toHaveBeenCalledTimes(2);
    const lines = warn.mock.calls.map((call) => String(call[0]));
    expect(lines[0]).toContain('[seo] page:telegram');
    expect(lines.join(' ')).toContain('description');
    expect(lines.join(' ')).not.toContain('pk_');
  });

  it('молчит на валидной записи', () => {
    const warn = vi.fn();
    reportSeoIssues(seoRecord(), undefined, { warn });
    expect(warn).not.toHaveBeenCalled();
  });
});
