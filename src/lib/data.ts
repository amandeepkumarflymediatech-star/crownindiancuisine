import siteData from "@/data/site.json";
import pagesData from "@/data/pages.json";
import menuData from "@/data/menu.json";
import postsIndexData from "@/data/posts-index.json";
import taxonomiesData from "@/data/taxonomies.json";

export interface PageSeo {
  title: string;
  description: string;
  canonical: string;
  robots: string[];
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  jsonLd: Record<string, unknown>[];
}

export interface PageFaq {
  question: string;
  answer: string;
  answerHtml: string;
}

export interface PageFormField {
  tag: string;
  type: string;
  name: string | null;
  id: string | null;
  placeholder: string | null;
  required: boolean;
  label: string | null;
}

export interface PageForm {
  id: string | null;
  class: string | null;
  action: string | null;
  method: string;
  fields: PageFormField[];
}

export interface PageSection {
  index: number;
  id: string | null;
  headings: { level: string; text: string }[];
  textBlocks: string[];
  images: { src: string; alt: string; nextPublicPath: string | null }[];
  buttons: { text: string; href: string | null }[];
}

export interface PageRecord {
  id: number;
  slug: string;
  route: string;
  wpTitle: string;
  date: string;
  modified: string;
  seo: PageSeo;
  headings: Record<string, string[]>;
  forms: PageForm[];
  faqs: PageFaq[];
  media: { src: string; remoteUrl: string }[];
  sections: PageSection[];
  html: string;
  markdown: string;
  text: string;
}

export interface MenuItem {
  name: string;
  price: string;
  description: string;
  image: string | null;
  alt: string;
  tags: string[];
}

export interface MenuCategory {
  id: string;
  name: string;
  items: MenuItem[];
}

export interface MenuDeal {
  group: string;
  label: string;
  title: string;
  price: string;
  lines: string[];
}

export interface PostSummary {
  id: number;
  slug: string;
  route: string;
  title: string;
  date: string;
  modified: string;
  categories: { id: number; name: string; slug: string }[];
  tags: { id: number; name: string; slug: string }[];
  featuredImage: string;
  featuredAlt: string;
  excerpt: string;
  readingMinutes: number;
  viewCount?: number;
  seoTitle: string;
  seoDescription: string;
}

export interface PostDetail extends PostSummary {
  author: { id: number; name: string; slug: string };
  seo: PageSeo;
  articleHtml: string;
  faqs?: PageFaq[];
}

export interface TaxonomyTerm {
  id: number;
  name: string;
  slug: string;
  count: number;
  description: string;
  link: string;
  route: string;
  seoTitle: string;
  seoDescription: string;
  canonical: string;
}

export const site = siteData;
export const pages = pagesData as unknown as Record<string, PageRecord>;
export const menu = menuData as {
  deals: MenuDeal[];
  categories: MenuCategory[];
  faqs: PageFaq[];
};
export const postsIndex = postsIndexData as PostSummary[];
export const taxonomies = taxonomiesData as {
  categories: TaxonomyTerm[];
  tags: TaxonomyTerm[];
};

export function getPageBySlug(slug: string): PageRecord | undefined {
  return pages[slug];
}

export function getAllRootSlugs(): string[] {
  const dedicatedRoutes = new Set([
    "home",
    "about-us",
    "our-menu",
    "offers",
    "gallery",
    "catering",
    "contact-us",
    "book-a-table",
    "blog",
  ]);
  const pageSlugs = Object.keys(pages).filter((s) => !dedicatedRoutes.has(s));
  const postSlugs = postsIndex.map((p) => p.slug);
  return [...pageSlugs, ...postSlugs];
}

export function formatDateAU(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-AU", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}
