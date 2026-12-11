import { Marked, type Renderer, type Tokens } from 'marked';
import sanitizeHtml from 'sanitize-html';

/**
 * Markdown контента CMS → безопасный HTML.
 *
 * Санитайзер обязателен: тексты пишет агент, и в них не должно быть script,
 * обработчиков on* и javascript:-ссылок. Заголовки h2–h6 получают id для оглавления,
 * внешние ссылки — rel="noopener noreferrer".
 */

const TRANSLIT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y',
  к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f',
  х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

const ALLOWED_TAGS = [
  'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'del', 'ins', 'mark', 'small', 'sub', 'sup',
  'blockquote', 'pre', 'code', 'hr', 'ul', 'ol', 'li',
  'h2', 'h3', 'h4', 'h5', 'h6',
  'a', 'img',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'figure', 'figcaption',
];

const ALLOWED_ATTRIBUTES = {
  a: ['href', 'title', 'rel', 'target', 'name'],
  img: ['src', 'alt', 'title', 'width', 'height', 'loading', 'decoding'],
  h2: ['id'],
  h3: ['id'],
  h4: ['id'],
  h5: ['id'],
  h6: ['id'],
  ol: ['start'],
  th: ['colspan', 'rowspan', 'align'],
  td: ['colspan', 'rowspan', 'align'],
};

export interface MarkdownOptions {
  /** Origin сайта: ссылки на него считаются внутренними и не получают rel. */
  siteOrigin?: string | undefined;
}

export interface Heading {
  depth: number;
  id: string;
  text: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

function escapeAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function decodeEntities(value: string): string {
  return value
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function htmlToText(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

/** Устойчивый id заголовка: латиница и цифры, кириллица транслитерируется. */
export function slugifyHeading(text: string): string {
  const lower = htmlToText(text).toLowerCase();
  let slug = '';
  for (const char of lower) {
    const mapped = TRANSLIT[char];
    if (mapped !== undefined) {
      slug += mapped;
    } else if (/[a-z0-9]/.test(char)) {
      slug += char;
    } else {
      slug += ' ';
    }
  }
  const normalized = slug.replace(/\s+/g, '-').replace(/-{2,}/g, '-').replace(/^-|-$/g, '');
  return normalized || 'section';
}

function createSlugger(): (text: string) => string {
  const seen = new Map<string, number>();
  return (text: string) => {
    const base = slugifyHeading(text);
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return count === 1 ? base : `${base}-${count}`;
  };
}

function isExternalHref(href: string, siteOrigin?: string): boolean {
  if (!/^https?:\/\//i.test(href)) return false;
  if (!siteOrigin) return true;
  try {
    return new URL(href).host !== new URL(siteOrigin).host;
  } catch {
    return true;
  }
}

function createMarked(options: MarkdownOptions, nextSlug: (text: string) => string): Marked {
  const instance = new Marked({ gfm: true, breaks: false });
  instance.use({
    renderer: {
      heading(this: Renderer, { tokens, depth }: Tokens.Heading): string {
        const inner = this.parser.parseInline(tokens);
        if (depth < 2) return `<h${depth}>${inner}</h${depth}>\n`;
        const id = nextSlug(htmlToText(inner));
        return `<h${depth} id="${escapeAttribute(id)}">${inner}</h${depth}>\n`;
      },
      link(this: Renderer, { href, title, tokens }: Tokens.Link): string {
        const inner = this.parser.parseInline(tokens);
        const attributes = [`href="${escapeAttribute(href)}"`];
        if (title) attributes.push(`title="${escapeAttribute(title)}"`);
        if (isExternalHref(href, options.siteOrigin)) attributes.push('rel="noopener noreferrer"');
        return `<a ${attributes.join(' ')}>${inner}</a>`;
      },
    },
  });
  return instance;
}

function sanitize(html: string, options: MarkdownOptions): string {
  return sanitizeHtml(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: ALLOWED_ATTRIBUTES,
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedSchemesByTag: { img: ['http', 'https'] },
    allowProtocolRelative: false,
    disallowedTagsMode: 'discard',
    transformTags: {
      // Сырой HTML в Markdown тоже проходит через санитайзер: внешние ссылки получают rel,
      // картинки — ленивую загрузку.
      a: (tagName, attribs) => {
        const next = { ...attribs };
        if (next.href && isExternalHref(next.href, options.siteOrigin) && !next.rel) {
          next.rel = 'noopener noreferrer';
        }
        return { tagName, attribs: next };
      },
      img: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, loading: attribs.loading ?? 'lazy', decoding: attribs.decoding ?? 'async' },
      }),
    },
  }).trim();
}

/** Markdown → безопасный HTML. */
export function renderMarkdown(markdown: string | null | undefined, options: MarkdownOptions = {}): string {
  const source = markdown?.trim();
  if (!source) return '';
  const marked = createMarked(options, createSlugger());
  const html = marked.parse(source, { async: false });
  return sanitize(html, options);
}

/** Markdown → обычный текст: для JSON-LD, meta description и оглавления. */
export function markdownToPlainText(markdown: string | null | undefined): string {
  if (!markdown?.trim()) return '';
  return decodeEntities(
    markdown
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/`([^`]*)`/g, '$1')
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/^>\s?/gm, '')
      .replace(/^\s*(?:[-*+]|\d+[.)])\s+/gm, '')
      .replace(/[*_~]{1,3}/g, '')
      .replace(/<[^>]*>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

/** Заголовки h2–h6 в порядке документа — из них собирается оглавление. */
export function parseHeadings(markdown: string | null | undefined): Heading[] {
  if (!markdown?.trim()) return [];
  const nextSlug = createSlugger();
  const headings: Heading[] = [];
  let fence: string | null = null;
  for (const line of markdown.split(/\r?\n/)) {
    const fenceMatch = /^\s*(```|~~~)/.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1] ?? '```';
      fence = fence === null ? marker : fence === marker ? null : fence;
      continue;
    }
    if (fence !== null) continue;
    const match = /^(#{2,6})\s+(.+?)\s*#*\s*$/.exec(line);
    const hashes = match?.[1];
    const title = match?.[2];
    if (!hashes || !title) continue;
    const text = markdownToPlainText(title);
    if (!text) continue;
    headings.push({ depth: hashes.length, id: nextSlug(text), text });
  }
  return headings;
}

/**
 * FAQ из Markdown: «### Вопрос?» и абзац ответа до следующего заголовка.
 * Ответ остаётся Markdown, чтобы шаблон мог его отрендерить; для JSON-LD есть
 * markdownToPlainText.
 */
export function parseFaq(markdown: string | null | undefined): FaqItem[] {
  if (!markdown?.trim()) return [];
  const items: FaqItem[] = [];
  let question: string | null = null;
  let answer: string[] = [];

  const flush = (): void => {
    if (question === null) return;
    const text = answer.join('\n').trim();
    if (question) items.push({ q: question, a: text });
    question = null;
    answer = [];
  };

  for (const line of markdown.split(/\r?\n/)) {
    const match = /^###\s+(.+?)\s*#*\s*$/.exec(line);
    const title = match?.[1];
    if (title) {
      flush();
      question = markdownToPlainText(title);
      continue;
    }
    if (question !== null) answer.push(line);
  }
  flush();
  return items;
}

/** Элементы Markdown-списка: benefits (маркированный) и steps (нумерованный). */
export function parseList(markdown: string | null | undefined): string[] {
  if (!markdown?.trim()) return [];
  const items: string[] = [];
  let current: string[] | null = null;

  const flush = (): void => {
    if (!current) return;
    const text = current.join(' ').replace(/\s+/g, ' ').trim();
    if (text) items.push(text);
    current = null;
  };

  for (const line of markdown.split(/\r?\n/)) {
    const bullet = /^\s{0,3}(?:[-*+]|\d+[.)])\s+(.*)$/.exec(line);
    const item = bullet?.[1];
    if (item !== undefined) {
      flush();
      current = [item.trim()];
      continue;
    }
    if (!line.trim()) continue;
    if (current && /^\s{2,}/.test(line)) {
      current.push(line.trim());
      continue;
    }
    if (current && /^\S/.test(line)) flush();
  }
  flush();
  return items;
}
