import type { SeoRecord } from '../record/record';

/**
 * Строгая валидация записи перед публикацией: без title, description и OG-картинки
 * страница уходит в noindex и не попадает в sitemap/RSS, а агент получает отчёт.
 */
export const TITLE_MAX_LENGTH = 60;
export const DESCRIPTION_MIN_LENGTH = 70;
export const DESCRIPTION_MAX_LENGTH = 160;

export interface SeoIssue {
  field: 'title' | 'description' | 'ogImage';
  level: 'error' | 'warning';
  message: string;
}

export interface SeoValidation {
  valid: boolean;
  errors: SeoIssue[];
  warnings: SeoIssue[];
}

/** Итоговый заголовок: SEO-заголовок важнее CMS-заголовка. */
export function recordTitle(record: SeoRecord): string {
  return (record.seoTitle ?? record.title).trim();
}

export function validateSeo(record: SeoRecord): SeoValidation {
  const errors: SeoIssue[] = [];
  const warnings: SeoIssue[] = [];

  const title = recordTitle(record);
  if (!title) {
    errors.push({ field: 'title', level: 'error', message: 'Пустой title: заполните seo_title/seo.title' });
  } else if (title.length > TITLE_MAX_LENGTH) {
    warnings.push({
      field: 'title',
      level: 'warning',
      message: `Title длиннее ${TITLE_MAX_LENGTH} знаков (${title.length})`,
    });
  }

  const description = record.description?.trim() ?? '';
  if (!description) {
    errors.push({
      field: 'description',
      level: 'error',
      message: 'Пустое description: заполните seo_description/seo.description',
    });
  } else if (description.length < DESCRIPTION_MIN_LENGTH || description.length > DESCRIPTION_MAX_LENGTH) {
    warnings.push({
      field: 'description',
      level: 'warning',
      message: `Description вне ${DESCRIPTION_MIN_LENGTH}–${DESCRIPTION_MAX_LENGTH} знаков (${description.length})`,
    });
  }

  if (!record.ogImage?.trim()) {
    errors.push({ field: 'ogImage', level: 'error', message: 'Нет OG-картинки: заполните cover или seo.og_image' });
  }

  return { valid: errors.length === 0, errors, warnings };
}

/**
 * Пишет проблемы SEO в лог сборки/рантайма: тип, слаг и тексты ошибок.
 * Секретов и ключей в записи нет, поэтому в лог уходят только эти поля.
 */
export function reportSeoIssues(
  record: SeoRecord,
  validation: SeoValidation = validateSeo(record),
  logger: Pick<Console, 'warn'> = console,
): SeoValidation {
  if (validation.errors.length === 0 && validation.warnings.length === 0) return validation;
  const label = `${record.type}:${record.slug}${record.locale ? ` (${record.locale})` : ''}`;
  for (const issue of [...validation.errors, ...validation.warnings]) {
    logger.warn(`[seo] ${label} ${issue.field}: ${issue.message}`);
  }
  return validation;
}
