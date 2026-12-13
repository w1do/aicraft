import { absoluteUrl } from '../../lib/routes';

export const NOINDEX_ALL = 'noindex, nofollow';

export function noindexFlag(value: string | null | undefined): boolean {
  const normalized = value?.trim().toLowerCase();
  return normalized === '1' || normalized === 'true';
}

export function robotsText(siteUrl: string, noindex: boolean): string {
  if (noindex) return ['User-agent: *', 'Disallow: /', ''].join('\n');
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    '',
    `Sitemap: ${absoluteUrl('/sitemap.xml', siteUrl)}`,
    '',
  ].join('\n');
}
