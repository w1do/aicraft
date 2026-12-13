import { SITE_NOINDEX } from 'astro:env/server';
import { noindexFlag } from '../../../shared/seo/robots/robots';

export function siteNoindex(): boolean {
  return noindexFlag(SITE_NOINDEX);
}
