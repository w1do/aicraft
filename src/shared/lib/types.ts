export interface PaginationMeta {
  per_page?: number | undefined;
  current_page?: number | undefined;
  last_page?: number | undefined;
  total?: number | undefined;
  next_cursor?: string | null | undefined;
  prev_cursor?: string | null | undefined;
}

export interface Envelope<T> {
  data: T;
  meta?: PaginationMeta | undefined;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: unknown;
  trace_id?: string;
}

export interface ApiErrorEnvelope {
  error: ApiErrorPayload;
}

export interface Seo {
  title: string | null;
  description: string | null;
  keywords: string | null;
  canonical: string | null;
  robots: string | null;
  og_title: string | null;
  og_description: string | null;
  og_image: string | null;
  twitter_card: string | null;
  json_ld: Record<string, unknown> | null;
}

export interface MediaAsset {
  id: number;
  url: string;
  alt: string | null;
}

export interface ContentPage {
  id: number;
  title: string;
  slug: string;
  body: string | null;
  locale: string;
  status: string;
  published_at: string | null;
  is_index: boolean;
  path: string;
  url: string | null;
  seo: Seo | null;
}

export interface PostBlock {
  id: string;
  title: string;
  markdown: string;
}

export interface Post {
  id: number;
  title: string;
  slug: string;
  body: string | null;
  locale: string;
  translation_group: string | null;
  status: string;
  scheduled_at: string | null;
  published_at: string | null;
  is_index: boolean;
  is_featured: boolean;
  primary_category_id: number | null;
  path: string;
  url: string | null;
  blocks: PostBlock[];
  categories: number[];
  tags: string[];
  seo: Seo | null;
  cover: MediaAsset | null;
  banner: MediaAsset | null;
}

export interface Category {
  id: number;
  name: string | Record<string, string>;
  name_translations?: Record<string, string>;
  slug: string;
  full_path?: string;
  description?: string | null;
  parent_id?: number | null;
  position?: number;
  is_index?: boolean;
  path?: string | null;
  url?: string | null;
  seo?: Seo | null;
  children?: Category[];
}

export interface MoneyValue {
  amount_minor: number;
  currency: string;
}

export interface Plan {
  code: string;
  name: string;
  price_minor: number;
  currency: string;
  interval: 'day' | 'month' | 'year';
  features?: string[];
}

export type EntryValue =
  | string
  | number
  | boolean
  | null
  | MoneyValue
  | MediaAsset
  | EntryValue[]
  | { [key: string]: EntryValue | undefined };

export interface CollectionEntry {
  id: number;
  collection: string;
  title: string;
  title_translations?: Record<string, string>;
  slug: string;
  status: string;
  published_at: string | null;
  position: number;
  values: Record<string, EntryValue>;
  values_raw: Record<string, unknown>;
  path: string | null;
  url: string | null;
  seo_title: string | null;
  seo_description: string | null;
}

export interface Company {
  legal_form: string | null;
  full_name: string | null;
  short_name: string | null;
  inn: string | null;
  kpp: string | null;
  ogrn: string | null;
  legal_address: string | null;
  postal_address: string | null;
  email: string | null;
  phone: string | null;
  bank: {
    name: string | null;
    bik: string | null;
    account: string | null;
    corr_account: string | null;
  } | null;
  tax_system: string | null;
  vat: string | null;
  documents_date: string | null;
  updated_at: string | null;
}

export interface AnalyticsConfig {
  yandex: { enabled: boolean; id: string | null };
  google: { enabled: boolean; id: string | null };
}

export interface LeadInput {
  telegram?: string | null;
  whatsapp?: string | null;
  max?: string | null;
  email?: string | null;
  phone?: string | null;
  subject?: string | null;
  source?: string | null;
  message?: string | null;
  payload?: Record<string, unknown>;
}

export interface LeadCreated {
  id: string;
  status: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  name?: string;
}

export interface Visitor {
  id: number;
  name: string;
  email: string;
  project_id: string;
  blocked: boolean;
}

export interface AuthSession {
  token: string;
  user: Visitor;
}
