import fs from "node:fs";
import path from "node:path";
import type {
  MenuCategory,
  MenuDeal,
  PageFaq,
  PageRecord,
  PageSeo,
  PostDetail,
  PostSummary,
  TaxonomyTerm,
} from "./data";
import type { SiteConfig } from "./site";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const POSTS_DIR = path.join(DATA_DIR, "posts");

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
  } catch {
    return fallback;
  }
}

function writeJsonFile(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

// ---- SITE CONFIG ----
export function readSiteConfigJson(): SiteConfig {
  return readJsonFile<SiteConfig>(path.join(DATA_DIR, "site.json"), {} as SiteConfig);
}

export function writeSiteConfigJson(cfg: SiteConfig): void {
  writeJsonFile(path.join(DATA_DIR, "site.json"), cfg);
}

// ---- GLOBAL SCRIPTS & SEO FILES ----
export function readGlobalScriptsJson(): { headerScripts: string; footerScripts: string } {
  return readJsonFile(path.join(DATA_DIR, "global-scripts.json"), {
    headerScripts: "",
    footerScripts: "",
  });
}

export function writeGlobalScriptsJson(cfg: {
  headerScripts: string;
  footerScripts: string;
}): void {
  writeJsonFile(path.join(DATA_DIR, "global-scripts.json"), cfg);
}

export function readSeoFilesJson(): {
  robotsTxt: string;
  llmsMode: "auto" | "custom";
  llmsCustom: string;
  llmsExtraNotes: string;
} | null {
  const p = path.join(DATA_DIR, "seo-files.json");
  if (!fs.existsSync(p)) return null;
  return readJsonFile(p, null);
}

export function writeSeoFilesJson(cfg: {
  robotsTxt: string;
  llmsMode: "auto" | "custom";
  llmsCustom: string;
  llmsExtraNotes: string;
}): void {
  writeJsonFile(path.join(DATA_DIR, "seo-files.json"), cfg);
}

// ---- PAGES ----
export function readAllPagesJson(): Record<string, PageRecord> {
  return readJsonFile<Record<string, PageRecord>>(path.join(DATA_DIR, "pages.json"), {});
}

export function readPageJson(slug: string): PageRecord | undefined {
  const all = readAllPagesJson();
  return all[slug];
}

export function upsertPageJson(input: {
  slug: string;
  route: string;
  wpTitle: string;
  html: string;
  seo: PageSeo;
  faqs?: PageFaq[];
}): number {
  const all = readAllPagesJson();
  const existing = all[input.slug];
  const nowIso = new Date().toISOString();
  const plainText = input.html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const maxId = Object.values(all).reduce((m, p) => Math.max(m, p.id || 0), 10000);
  const id = existing?.id || maxId + 1;

  const cleanFaqs = Array.isArray(input.faqs)
    ? input.faqs.map((f) => ({
        question: f.question.trim(),
        answer: (f.answer || f.answerHtml || "")
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim(),
        answerHtml: (f.answerHtml || `<p>${f.answer}</p>`).trim(),
      }))
    : existing?.faqs || [];

  const nextSeo = Array.isArray(input.faqs)
    ? { ...input.seo, jsonLd: syncFaqJsonLd(input.seo.jsonLd, cleanFaqs) }
    : input.seo;

  all[input.slug] = {
    id,
    slug: input.slug,
    route: input.route,
    wpTitle: input.wpTitle,
    date: existing?.date || nowIso,
    modified: nowIso,
    seo: nextSeo,
    headings: existing?.headings || {},
    forms: existing?.forms || [],
    faqs: cleanFaqs,
    media: existing?.media || [],
    sections: existing?.sections || [],
    html: input.html,
    markdown: existing?.markdown || "",
    text: plainText,
  };

  writeJsonFile(path.join(DATA_DIR, "pages.json"), all);
  return id;
}

export function updatePageSeoJson(slug: string, seo: PageSeo): boolean {
  const all = readAllPagesJson();
  if (!all[slug]) return false;
  all[slug] = {
    ...all[slug],
    seo,
    modified: new Date().toISOString(),
  };
  writeJsonFile(path.join(DATA_DIR, "pages.json"), all);
  return true;
}

export function syncFaqJsonLd(
  existingJsonLd: Record<string, unknown>[] | undefined,
  faqs: PageFaq[]
): Record<string, unknown>[] {
  const filtered = (existingJsonLd || []).filter(
    (item) => item && item["@type"] !== "FAQPage"
  );
  if (faqs.length === 0) return filtered;
  return [
    ...filtered,
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: f.answerHtml || f.answer,
        },
      })),
    },
  ];
}

export function updatePageFaqsJson(slug: string, faqs: PageFaq[]): { ok: boolean; route?: string } {
  const all = readAllPagesJson();
  if (!all[slug]) return { ok: false };
  const cleanFaqs = faqs.map((f) => ({
    question: f.question.trim(),
    answer: (f.answer || f.answerHtml || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
    answerHtml: (f.answerHtml || `<p>${f.answer}</p>`).trim(),
  }));

  all[slug] = {
    ...all[slug],
    faqs: cleanFaqs,
    seo: {
      ...all[slug].seo,
      jsonLd: syncFaqJsonLd(all[slug].seo?.jsonLd, cleanFaqs),
    },
    modified: new Date().toISOString(),
  };
  writeJsonFile(path.join(DATA_DIR, "pages.json"), all);

  if (slug === "our-menu") {
    const m = readMenuJson();
    writeMenuJson({ ...m, faqs: cleanFaqs });
  }
  return { ok: true, route: all[slug].route };
}

export function deletePageJson(slug: string): boolean {
  const all = readAllPagesJson();
  if (!all[slug]) return false;
  delete all[slug];
  writeJsonFile(path.join(DATA_DIR, "pages.json"), all);
  return true;
}

// ---- TAXONOMIES ----
export function readTaxonomiesJson(): {
  categories: TaxonomyTerm[];
  tags: TaxonomyTerm[];
} {
  return readJsonFile(path.join(DATA_DIR, "taxonomies.json"), {
    categories: [],
    tags: [],
  });
}

// ---- POST VIEWS ----
const VIEWS_FILE = path.join(DATA_DIR, "post-views.json");

export function readPostViewsJson(): Record<string, number> {
  return readJsonFile<Record<string, number>>(VIEWS_FILE, {});
}

export function getPostViewCountJson(slug: string): number {
  const views = readPostViewsJson();
  return Number(views[slug] || 0);
}

export function incrementPostViewCountJson(slug: string): number {
  const views = readPostViewsJson();
  const next = Number(views[slug] || 0) + 1;
  views[slug] = next;
  writeJsonFile(VIEWS_FILE, views);
  return next;
}

export function setPostViewCountJson(slug: string, count: number): void {
  const views = readPostViewsJson();
  views[slug] = Math.max(0, Math.floor(count));
  writeJsonFile(VIEWS_FILE, views);
}

// ---- POSTS ----
export function readPostsIndexJson(): PostSummary[] {
  const list = readJsonFile<PostSummary[]>(path.join(DATA_DIR, "posts-index.json"), []);
  const views = readPostViewsJson();
  return list.map((p) => ({
    ...p,
    viewCount: views[p.slug] ?? p.viewCount ?? 0,
  }));
}

export function readPostDetailJson(slug: string): PostDetail | null {
  const safeSlug = slug.replace(/[^a-zA-Z0-9_-]/g, "");
  const filePath = path.join(POSTS_DIR, `${safeSlug}.json`);
  if (!fs.existsSync(filePath)) return null;
  const detail = readJsonFile<PostDetail | null>(filePath, null);
  if (!detail) return null;
  const views = readPostViewsJson();
  return {
    ...detail,
    viewCount: views[detail.slug] ?? detail.viewCount ?? 0,
  };
}

export function upsertPostJson(input: {
  id?: number;
  title: string;
  slug: string;
  excerpt: string;
  articleHtml: string;
  featuredImage: string;
  featuredAlt: string;
  authorName: string;
  date?: string;
  readingMinutes?: number;
  viewCount?: number;
  faqs?: PageFaq[];
  categoryIds: number[];
  tagNames: string[];
  seo: PageSeo;
}): number {
  const index = readPostsIndexJson();
  const taxonomies = readTaxonomiesJson();
  const nowIso = new Date().toISOString();
  const words = input.articleHtml
    .replace(/<[^>]+>/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const readingMinutes =
    input.readingMinutes && input.readingMinutes > 0
      ? Math.round(input.readingMinutes)
      : Math.max(1, Math.ceil(words / 220));

  const existingSummary = input.id
    ? index.find((p) => p.id === input.id)
    : index.find((p) => p.slug === input.slug);

  const maxId = index.reduce((m, p) => Math.max(m, p.id || 0), 10000);
  const postId = existingSummary?.id || maxId + 1;

  // If slug changed on an update, delete old file
  if (existingSummary && existingSummary.slug !== input.slug) {
    const oldFile = path.join(POSTS_DIR, `${existingSummary.slug}.json`);
    if (fs.existsSync(oldFile)) fs.unlinkSync(oldFile);
  }

  const matchedCats = taxonomies.categories
    .filter((c) => input.categoryIds.includes(c.id))
    .map((c) => ({ id: c.id, name: c.name, slug: c.slug }));

  const matchedTags = input.tagNames
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((name, idx) => {
      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const found = taxonomies.tags.find((t) => t.slug === slug);
      return found
        ? { id: found.id, name: found.name, slug: found.slug }
        : { id: 90000 + idx, name, slug };
    });

  const existingDetail = readPostDetailJson(existingSummary?.slug || input.slug);
  const cleanFaqs: PageFaq[] = Array.isArray(input.faqs)
    ? input.faqs.map((f) => ({
        question: f.question.trim(),
        answer: (f.answer || f.answerHtml || "")
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim(),
        answerHtml: (f.answerHtml || `<p>${f.answer}</p>`).trim(),
      }))
    : existingDetail?.faqs || [];
  const nextSeo = Array.isArray(input.faqs)
    ? { ...input.seo, jsonLd: syncFaqJsonLd(input.seo.jsonLd, cleanFaqs) }
    : input.seo;

  const detail: PostDetail = {
    id: postId,
    slug: input.slug,
    route: `/${input.slug}/`,
    title: input.title,
    date:
      input.date && !Number.isNaN(Date.parse(input.date))
        ? new Date(input.date).toISOString()
        : existingSummary?.date || nowIso,
    modified: nowIso,
    author: { id: 1, name: input.authorName || "Crown Indian Cuisine", slug: "admin" },
    categories: matchedCats,
    tags: matchedTags,
    featuredImage: input.featuredImage,
    featuredAlt: input.featuredAlt || input.title,
    excerpt: input.excerpt,
    readingMinutes,
    seoTitle: nextSeo.title,
    seoDescription: nextSeo.description,
    seo: nextSeo,
    articleHtml: input.articleHtml,
    faqs: cleanFaqs,
  };

  writeJsonFile(path.join(POSTS_DIR, `${input.slug}.json`), detail);

  const summary: PostSummary = {
    id: detail.id,
    slug: detail.slug,
    route: detail.route,
    title: detail.title,
    date: detail.date,
    modified: detail.modified,
    categories: detail.categories,
    tags: detail.tags,
    featuredImage: detail.featuredImage,
    featuredAlt: detail.featuredAlt,
    excerpt: detail.excerpt,
    readingMinutes: detail.readingMinutes,
    seoTitle: detail.seo.title,
    seoDescription: detail.seo.description,
  };

  const nextIndex = [
    summary,
    ...index.filter((p) => p.id !== postId && p.slug !== input.slug),
  ].sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  writeJsonFile(path.join(DATA_DIR, "posts-index.json"), nextIndex);
  if (typeof input.viewCount === "number" && !Number.isNaN(input.viewCount)) {
    setPostViewCountJson(input.slug, input.viewCount);
  }
  return postId;
}

export function deletePostJson(id: number): { ok: boolean; slug?: string } {
  const index = readPostsIndexJson();
  const found = index.find((p) => p.id === id);
  if (!found) return { ok: false };

  const nextIndex = index.filter((p) => p.id !== id);
  writeJsonFile(path.join(DATA_DIR, "posts-index.json"), nextIndex);

  const detailFile = path.join(POSTS_DIR, `${found.slug}.json`);
  if (fs.existsSync(detailFile)) fs.unlinkSync(detailFile);
  return { ok: true, slug: found.slug };
}

// ---- MENU ----
export function readMenuJson(): {
  deals: MenuDeal[];
  categories: MenuCategory[];
  faqs: PageFaq[];
} {
  return readJsonFile(path.join(DATA_DIR, "menu.json"), {
    deals: [],
    categories: [],
    faqs: [],
  });
}

export function writeMenuJson(menu: {
  deals: MenuDeal[];
  categories: MenuCategory[];
  faqs: PageFaq[];
}): void {
  writeJsonFile(path.join(DATA_DIR, "menu.json"), menu);
}
