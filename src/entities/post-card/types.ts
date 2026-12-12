export interface PostCardCover {
  url: string;
  alt?: string | null;
}

export interface PostCardItem {
  slug: string;
  title: string;
  lead?: string | null;
  publishedAt?: string | null;
  cover?: PostCardCover | null;
  href: string;
  categoryLabel?: string | null;
}
