import { SITE_URL } from 'astro:env/server';
import { ApiError } from '../../lib/api/errors';
import type { Company } from '../../lib/api/types';
import type { FaqItem } from '../../shared/lib/content/markdown';
import {
  hreflangAlternates,
  hubTranslationPairs,
  translationPairs,
  type HubPages,
  type Translatable,
} from '../../shared/seo/hreflang/hreflang';
import {
  articleJsonLd,
  breadcrumbJsonLd,
  faqJsonLd,
  organizationJsonLd,
  softwareApplicationJsonLd,
  websiteJsonLd,
  type BreadcrumbItem,
  type JsonLdContext,
} from '../../shared/seo/json-ld/jsonld';
import { buildMeta, type BuiltMeta, type MetaAlternate } from '../../shared/seo/meta/meta';
import type { SeoRecord } from '../../shared/seo/record/record';
import { reportSeoIssues, validateSeo } from '../../shared/seo/validate/validate';
import { absoluteUrl, type Locale } from '../../shared/lib/routes';
import type { Crumb } from '../../shared/lib/links';
import { getCompany } from '../../lib/server/cms';
import { ogImageSize } from '../../lib/server/og-image';
import { siteNoindex } from '../../lib/server/seo/noindex';

export interface PageHead {
  meta: BuiltMeta;
  jsonLd: Record<string, unknown>[];
}

export interface HeadInput {
  record: SeoRecord;
  path: string;
  locale: Locale;
  crumbs?: BreadcrumbItem[];
  faq?: FaqItem[];
  article?: boolean;
  app?: boolean;
  translations?: Translatable[];
  alternates?: MetaAlternate[];
  noindex?: boolean;
}

export async function loadCompany(): Promise<Company | null> {
  try {
    return await getCompany();
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

function alternatesFor(input: HeadInput): MetaAlternate[] {
  if (input.alternates) return input.alternates;
  const current: Translatable = {
    locale: input.locale,
    translationGroup: input.record.translationGroup,
    path: input.path,
  };
  const pairs = translationPairs(current, input.translations ?? []);
  return hreflangAlternates(pairs, SITE_URL);
}

export function hubAlternates(pages: HubPages): MetaAlternate[] {
  return hreflangAlternates(hubTranslationPairs(pages), SITE_URL);
}

export async function pageHead(input: HeadInput, company: Company | null): Promise<PageHead> {
  const image = input.record.ogImage?.trim();
  const imageSize = image ? await ogImageSize(absoluteUrl(image, SITE_URL)) : null;
  const validation = reportSeoIssues(input.record, validateSeo(input.record, imageSize));
  const noindex = input.noindex === true || !validation.valid || !input.record.isIndex;

  const meta = buildMeta(input.record, {
    siteUrl: SITE_URL,
    path: input.path,
    locale: input.locale,
    alternates: alternatesFor(input),
    imageSize,
    noindex,
    siteNoindex: siteNoindex(),
  });

  const ctx: JsonLdContext = { siteUrl: SITE_URL, company };
  const jsonLd: Record<string, unknown>[] = [organizationJsonLd(ctx), websiteJsonLd(ctx)];

  if (input.crumbs && input.crumbs.length > 0) {
    const breadcrumbs = breadcrumbJsonLd(input.crumbs, ctx);
    if (breadcrumbs) jsonLd.push(breadcrumbs);
  }
  if (input.faq && input.faq.length > 0) {
    const faq = faqJsonLd(input.faq);
    if (faq) jsonLd.push(faq);
  }
  if (input.article) {
    jsonLd.push(articleJsonLd(input.record, { ...ctx, path: input.path }));
  } else if (input.app) {
    jsonLd.push(softwareApplicationJsonLd(input.record, { ...ctx, path: input.path }));
  }

  return { meta, jsonLd };
}

export function breadcrumbItems(crumbs: Crumb[], currentPath: string): BreadcrumbItem[] {
  return crumbs.map((crumb) => ({ name: crumb.label, path: crumb.href ?? currentPath }));
}

export function staticHead(input: {
  title: string;
  description: string;
  path: string;
  locale: Locale;
  noindex?: boolean;
  crumbs?: Crumb[];
}): PageHead {
  const meta = buildMeta(
    {
      type: 'page',
      slug: input.path,
      title: input.title,
      seoTitle: input.title,
      description: input.description,
      lead: input.description,
      ogTitle: null,
      ogDescription: null,
      ogImage: null,
      ogImageAlt: null,
      canonical: null,
      twitterCard: null,
      robots: input.noindex ? 'noindex, nofollow' : null,
      isIndex: !input.noindex,
      locale: input.locale,
      translationGroup: null,
      publishedAt: null,
      modifiedAt: null,
    },
    {
      siteUrl: SITE_URL,
      path: input.path,
      locale: input.locale,
      noindex: input.noindex,
      siteNoindex: siteNoindex(),
    },
  );
  const ctx: JsonLdContext = { siteUrl: SITE_URL };
  const jsonLd: Record<string, unknown>[] = [organizationJsonLd(ctx), websiteJsonLd(ctx)];
  if (input.crumbs && input.crumbs.length > 0) {
    const breadcrumbs = breadcrumbJsonLd(breadcrumbItems(input.crumbs, input.path), ctx);
    if (breadcrumbs) jsonLd.push(breadcrumbs);
  }
  return { meta, jsonLd };
}
