import { SITE_URL } from 'astro:env/server';
import type { ContentPage } from '../api/types';
import type { Locale } from '../../shared/lib/routes';
import type { Crumb } from '../../shared/lib/links';
import { hreflangAlternates, legalTranslationPairs, type HubPages } from '../../shared/seo/hreflang/hreflang';
import {
  breadcrumbJsonLd,
  organizationJsonLd,
  webPageJsonLd,
  websiteJsonLd,
  type JsonLdContext,
} from '../../shared/seo/json-ld/jsonld';
import { buildMeta, type BuiltMeta } from '../../shared/seo/meta/meta';
import { recordFromPage, type SeoRecord } from '../../shared/seo/record/record';
import { siteNoindex } from '../server/seo/noindex';

export interface LegalHeadInput {
  page: ContentPage;
  locale: Locale;
  path: string;
  crumbs: Crumb[];
  sibling: ContentPage | null;
}

export interface LegalHead {
  meta: BuiltMeta;
  jsonLd: Record<string, unknown>[];
}

export function legalHead(input: LegalHeadInput): LegalHead {
  const { page, locale, path, crumbs, sibling } = input;
  const record: SeoRecord = {
    ...recordFromPage(page),
    description: page.seo?.description ?? page.title,
    canonical: null,
    robots: page.is_index ? 'index, follow' : 'noindex, follow',
    isIndex: page.is_index,
  };
  const translations: HubPages =
    locale === 'ru' ? { ru: true, en: sibling !== null } : { ru: sibling !== null, en: true };
  const alternates = hreflangAlternates(legalTranslationPairs(translations), SITE_URL);
  const meta = buildMeta(record, { siteUrl: SITE_URL, path, locale, alternates, siteNoindex: siteNoindex() });
  const ctx: JsonLdContext = { siteUrl: SITE_URL, locale };
  const jsonLd: Record<string, unknown>[] = [organizationJsonLd(ctx), websiteJsonLd(ctx)];
  const breadcrumbs = breadcrumbJsonLd(
    crumbs.map((crumb) => ({ name: crumb.label, path: crumb.href ?? path })),
    ctx,
  );
  if (breadcrumbs) jsonLd.push(breadcrumbs);
  jsonLd.push(webPageJsonLd(record, { ...ctx, path }));
  return { meta, jsonLd };
}
