import type { Company } from '../../../lib/api/types';
import { markdownToPlainText, type FaqItem } from '../../../lib/content/markdown';
import { absoluteUrl, DEFAULT_LOCALE, type Locale } from '../../../lib/routes';
import type { SeoRecord } from '../record/record';
import { DEFAULT_SITE_NAME } from '../meta/meta';

export interface JsonLdContext {
  siteUrl: string;
  siteName?: string | undefined;
  locale?: Locale | undefined;
  company?: Company | null | undefined;
}

type JsonLd = Record<string, unknown>;

function siteNameOf(ctx: JsonLdContext): string {
  return ctx.siteName?.trim() || DEFAULT_SITE_NAME;
}

function organizationId(ctx: JsonLdContext): string {
  return `${absoluteUrl('/', ctx.siteUrl)}#organization`;
}

export function organizationJsonLd(ctx: JsonLdContext): JsonLd {
  const company = ctx.company;
  const name = company?.short_name?.trim() || company?.full_name?.trim() || siteNameOf(ctx);
  const data: JsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': organizationId(ctx),
    name,
    url: absoluteUrl('/', ctx.siteUrl),
  };
  const email = company?.email?.trim();
  const phone = company?.phone?.trim();
  if (email || phone) {
    data.contactPoint = {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      ...(email ? { email } : {}),
      ...(phone ? { telephone: phone } : {}),
    };
  }
  if (company?.legal_address?.trim()) data.address = company.legal_address.trim();
  if (company?.inn?.trim()) data.taxID = company.inn.trim();
  return data;
}

export function websiteJsonLd(ctx: JsonLdContext): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${absoluteUrl('/', ctx.siteUrl)}#website`,
    name: siteNameOf(ctx),
    url: absoluteUrl('/', ctx.siteUrl),
    inLanguage: ctx.locale ?? DEFAULT_LOCALE,
    publisher: { '@id': organizationId(ctx) },
  };
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(items: BreadcrumbItem[], ctx: JsonLdContext): JsonLd | null {
  const list = items.filter((item) => item.name.trim() && item.path.trim());
  if (list.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: list.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name.trim(),
      item: absoluteUrl(item.path, ctx.siteUrl),
    })),
  };
}

export function faqJsonLd(items: FaqItem[]): JsonLd | null {
  const pairs = items
    .map((item) => ({ question: item.q.trim(), answer: markdownToPlainText(item.a) }))
    .filter((item) => item.question && item.answer);
  if (pairs.length < 2) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: pairs.map((pair) => ({
      '@type': 'Question',
      name: pair.question,
      acceptedAnswer: { '@type': 'Answer', text: pair.answer },
    })),
  };
}

export interface ArticleContext extends JsonLdContext {
  path: string;
}

export function articleJsonLd(record: SeoRecord, ctx: ArticleContext): JsonLd {
  const url = absoluteUrl(ctx.path, ctx.siteUrl);
  const headline = (record.seoTitle ?? record.title).trim();
  const data: JsonLd = {
    '@context': 'https://schema.org',
    '@type': record.type === 'post' ? 'BlogPosting' : 'Article',
    headline,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    url,
    inLanguage: record.locale,
    author: { '@type': 'Organization', name: siteNameOf(ctx), url: absoluteUrl('/', ctx.siteUrl) },
    publisher: { '@id': organizationId(ctx) },
  };
  if (record.description?.trim()) data.description = record.description.trim();
  if (record.publishedAt) data.datePublished = record.publishedAt;
  if (record.modifiedAt ?? record.publishedAt) data.dateModified = record.modifiedAt ?? record.publishedAt;
  if (record.ogImage?.trim()) data.image = absoluteUrl(record.ogImage, ctx.siteUrl);
  return data;
}

export function softwareApplicationJsonLd(record: SeoRecord, ctx: ArticleContext): JsonLd {
  const data: JsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: (record.seoTitle ?? record.title).trim() || siteNameOf(ctx),
    url: absoluteUrl(ctx.path, ctx.siteUrl),
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    inLanguage: record.locale,
  };
  const description = record.description?.trim() || record.lead?.trim();
  if (description) data.description = description;
  return data;
}

export function webPageJsonLd(record: SeoRecord, ctx: ArticleContext): JsonLd {
  const url = absoluteUrl(ctx.path, ctx.siteUrl);
  const data: JsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': url,
    url,
    name: (record.seoTitle ?? record.title).trim() || siteNameOf(ctx),
    inLanguage: record.locale,
    isPartOf: { '@id': `${absoluteUrl('/', ctx.siteUrl)}#website` },
  };
  const description = record.description?.trim() || record.lead?.trim();
  if (description) data.description = description;
  return data;
}

export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
