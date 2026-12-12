import { describe, expect, it, vi } from 'vitest';
import { reportSeoIssues, validateSeo } from '../src/shared/seo/validate/validate';
import { DESCRIPTION, seoRecord } from './seo-fixtures';

const OG_SIZE = { width: 1200, height: 630, type: 'image/jpeg' };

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
    const shortTitle = validateSeo(seoRecord({ seoTitle: 'т'.repeat(49) }));
    const longTitle = validateSeo(seoRecord({ seoTitle: 'т'.repeat(61) }));
    const shortDescription = validateSeo(seoRecord({ description: 'д'.repeat(139) }));
    const longDescription = validateSeo(seoRecord({ description: 'д'.repeat(161) }));

    expect(shortTitle.valid).toBe(true);
    expect(shortTitle.warnings[0]?.field).toBe('title');
    expect(longTitle.warnings[0]?.field).toBe('title');
    expect(shortDescription.warnings[0]?.field).toBe('description');
    expect(longDescription.warnings[0]?.field).toBe('description');
  });

  it('не предупреждает на границах 50–60 и 140–160', () => {
    const short = validateSeo(seoRecord({ seoTitle: 'т'.repeat(50), description: 'д'.repeat(140) }));
    const long = validateSeo(seoRecord({ seoTitle: 'т'.repeat(60), description: 'д'.repeat(160) }));

    expect(short.warnings).toEqual([]);
    expect(long.warnings).toEqual([]);
    expect(DESCRIPTION.length).toBeGreaterThanOrEqual(140);
  });

  it('предупреждает об OG-картинке не 1200×630, когда размеры известны', () => {
    const wide = validateSeo(seoRecord(), { width: 4000, height: 3114, type: 'image/jpeg' });
    const exact = validateSeo(seoRecord(), OG_SIZE);
    const unknown = validateSeo(seoRecord(), null);

    expect(wide.valid).toBe(true);
    expect(wide.warnings).toHaveLength(1);
    expect(wide.warnings[0]?.field).toBe('ogImage');
    expect(wide.warnings[0]?.message).toContain('4000×3114');
    expect(exact.warnings).toEqual([]);
    expect(unknown.warnings).toEqual([]);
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
