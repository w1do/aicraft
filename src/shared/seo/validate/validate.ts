import type { ImageSize } from '../meta/meta';
import type { SeoRecord } from '../record/record';

export const TITLE_MIN_LENGTH = 50;
export const TITLE_MAX_LENGTH = 60;
export const DESCRIPTION_MIN_LENGTH = 140;
export const DESCRIPTION_MAX_LENGTH = 160;
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

export type SeoField = 'title' | 'description' | 'ogImage';

export interface SeoIssue {
  field: SeoField;
  level: 'error' | 'warning';
  message: string;
}

export interface SeoValidation {
  valid: boolean;
  errors: SeoIssue[];
  warnings: SeoIssue[];
}

export function recordTitle(record: SeoRecord): string {
  return (record.seoTitle ?? record.title).trim();
}

export function validateSeo(record: SeoRecord, imageSize?: ImageSize | null): SeoValidation {
  const errors: SeoIssue[] = [];
  const warnings: SeoIssue[] = [];

  const title = recordTitle(record);
  if (!title) {
    errors.push({ field: 'title', level: 'error', message: 'Пустой title: заполните seo_title/seo.title' });
  } else if (title.length < TITLE_MIN_LENGTH || title.length > TITLE_MAX_LENGTH) {
    warnings.push({
      field: 'title',
      level: 'warning',
      message: `Title вне ${TITLE_MIN_LENGTH}–${TITLE_MAX_LENGTH} знаков (${title.length})`,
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
  } else if (imageSize && (imageSize.width !== OG_IMAGE_WIDTH || imageSize.height !== OG_IMAGE_HEIGHT)) {
    warnings.push({
      field: 'ogImage',
      level: 'warning',
      message: `OG-картинка ${imageSize.width}×${imageSize.height}, ожидается ${OG_IMAGE_WIDTH}×${OG_IMAGE_HEIGHT}`,
    });
  }

  return { valid: errors.length === 0, errors, warnings };
}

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
