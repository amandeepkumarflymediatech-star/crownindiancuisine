import type { RowDataPacket } from "mysql2/promise";
import { getPool, isDatabaseConfigured } from "./db";
import { ensureMysqlReady } from "./mysql-bootstrap.server";
import {
  getPostViewCountJson,
  incrementPostViewCountJson,
  readAllPagesJson,
  readMenuJson,
  readPageJson,
  readPostDetailJson,
  readPostsIndexJson,
  readSiteConfigJson,
  readTaxonomiesJson,
} from "./json-store.server";
import type {
  MenuCategory,
  MenuDeal,
  PageRecord,
  PostDetail,
  PostSummary,
  TaxonomyTerm,
} from "./data";
import type { SiteConfig } from "./site";

export function shouldUseMysqlContent(): boolean {
  return isDatabaseConfigured() && process.env.USE_MYSQL_CONTENT !== "false";
}

function stripLegacyPostHtml(html: string): string {
  if (!html) return html;
  return html
    .replace(/<div[^>]*class="[^"]*pvc_clear[^"]*"[^>]*>\s*<\/div>/gi, "")
    .replace(/<p[^>]*class="[^"]*pvc_stats[^"]*"[^>]*>[\s\S]*?<\/p>/gi, "")
    .trimStart();
}

function parseJsonField<T>(val: unknown, fallback: T): T {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return val as T;
}

export async function fetchPageFromDb(slug: string): Promise<PageRecord | undefined> {
  if (!shouldUseMysqlContent()) return readPageJson(slug);
  try {
    await ensureMysqlReady();
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM pages WHERE slug = ? LIMIT 1",
      [slug]
    );
    const row = rows[0];
    if (!row) return readPageJson(slug);
    return {
      id: row.id,
      slug: row.slug,
      route: row.route,
      wpTitle: row.wp_title,
      date: row.published_at ? new Date(row.published_at).toISOString() : "",
      modified: row.modified_at ? new Date(row.modified_at).toISOString() : "",
      seo: parseJsonField(row.seo_json, readPageJson(slug)?.seo || {
        title: row.wp_title,
        description: "",
        canonical: "",
        robots: ["index, follow"],
        ogTitle: row.wp_title,
        ogDescription: "",
        ogImage: "",
        jsonLd: [],
      }),
      headings: parseJsonField(row.headings_json, {}),
      forms: parseJsonField(row.forms_json, []),
      faqs: parseJsonField(row.faqs_json, []),
      media: parseJsonField(row.media_json, []),
      sections: parseJsonField(row.sections_json, []),
      html: row.html,
      markdown: row.markdown,
      text: row.plain_text,
    };
  } catch {
    return readPageJson(slug);
  }
}

export async function fetchAllPagesFromDb(): Promise<
  {
    id: number;
    slug: string;
    route: string;
    wpTitle: string;
    seo: PageRecord["seo"];
    modified: string;
  }[]
> {
  const jsonFallback = Object.values(readAllPagesJson()).map((p) => ({
    id: p.id,
    slug: p.slug,
    route: p.route,
    wpTitle: p.wpTitle,
    seo: p.seo,
    modified: p.modified,
  }));

  if (!shouldUseMysqlContent()) return jsonFallback;
  try {
    await ensureMysqlReady();
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT id, slug, route, wp_title, seo_json, modified_at FROM pages ORDER BY route ASC"
    );
    if (!rows.length) return jsonFallback;
    return rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      route: r.route,
      wpTitle: r.wp_title,
      seo: parseJsonField(r.seo_json, readPageJson(r.slug)?.seo || {
        title: r.wp_title,
        description: "",
        canonical: "",
        robots: ["index, follow"],
        ogTitle: r.wp_title,
        ogDescription: "",
        ogImage: "",
        jsonLd: [],
      }),
      modified: r.modified_at ? new Date(r.modified_at).toISOString() : "",
    }));
  } catch {
    return jsonFallback;
  }
}

export async function fetchMenuFromDb(): Promise<{
  deals: MenuDeal[];
  categories: MenuCategory[];
  faqs: PageRecord["faqs"];
}> {
  const jsonMenu = readMenuJson();
  if (!shouldUseMysqlContent()) return jsonMenu;
  try {
    await ensureMysqlReady();
    const pool = getPool();
    const [dealRows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM menu_deals ORDER BY sort_order ASC, id ASC"
    );
    const [catRows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM menu_categories ORDER BY sort_order ASC, id ASC"
    );
    const [itemRows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM menu_items ORDER BY sort_order ASC, id ASC"
    );

    if (!catRows.length && !dealRows.length) return jsonMenu;

    const itemsByCat = new Map<number, MenuCategory["items"]>();
    for (const item of itemRows) {
      const list = itemsByCat.get(item.category_id) || [];
      list.push({
        name: item.name,
        price: item.price,
        description: item.description,
        image: item.image,
        alt: item.alt,
        tags: parseJsonField<string[]>(item.tags_json, []),
      });
      itemsByCat.set(item.category_id, list);
    }

    const menuPage = await fetchPageFromDb("our-menu");

    return {
      deals: dealRows.map((d) => ({
        group: d.deal_group,
        label: d.label,
        title: d.title,
        price: d.price,
        lines: parseJsonField<string[]>(d.lines_json, []),
      })),
      categories: catRows.map((c) => ({
        id: c.slug,
        name: c.name,
        items: itemsByCat.get(c.id) || [],
      })),
      faqs: menuPage?.faqs || jsonMenu.faqs,
    };
  } catch {
    return jsonMenu;
  }
}

export async function fetchPostBySlugFromDb(slug: string): Promise<PostDetail | null> {
  const cleanPost = (p: PostDetail | null): PostDetail | null =>
    p ? { ...p, articleHtml: stripLegacyPostHtml(p.articleHtml) } : null;

  if (!shouldUseMysqlContent()) return cleanPost(readPostDetailJson(slug));
  try {
    await ensureMysqlReady();
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM posts WHERE slug = ? LIMIT 1",
      [slug]
    );
    const row = rows[0];
    if (!row) return cleanPost(readPostDetailJson(slug));

    const [cats] = await pool.query<RowDataPacket[]>(
      `SELECT c.id, c.name, c.slug FROM categories c
       INNER JOIN post_categories pc ON pc.category_id = c.id
       WHERE pc.post_id = ?`,
      [row.id]
    );
    const [tags] = await pool.query<RowDataPacket[]>(
      `SELECT t.id, t.name, t.slug FROM tags t
       INNER JOIN post_tags pt ON pt.tag_id = t.id
       WHERE pt.post_id = ?`,
      [row.id]
    );

    return {
      id: row.id,
      slug: row.slug,
      route: row.route,
      title: row.title,
      date: row.published_at ? new Date(row.published_at).toISOString() : "",
      modified: row.modified_at ? new Date(row.modified_at).toISOString() : "",
      author: { id: 1, name: row.author_name, slug: "admin" },
      categories: cats.map((c) => ({ id: c.id, name: c.name, slug: c.slug })),
      tags: tags.map((t) => ({ id: t.id, name: t.name, slug: t.slug })),
      featuredImage: row.featured_image,
      featuredAlt: row.featured_alt,
      excerpt: row.excerpt,
      readingMinutes: row.reading_minutes,
      viewCount: Number(row.view_count || 0),
      seoTitle: "",
      seoDescription: "",
      seo: parseJsonField(row.seo_json, {
        title: row.title,
        description: row.excerpt,
        canonical: "",
        robots: ["index, follow"],
        ogTitle: row.title,
        ogDescription: row.excerpt,
        ogImage: row.featured_image,
        jsonLd: [],
      }),
      articleHtml: stripLegacyPostHtml(row.article_html),
      faqs: parseJsonField(row.faqs_json, []),
    };
  } catch {
    return cleanPost(readPostDetailJson(slug));
  }
}

export async function fetchPostsIndexFromDb(): Promise<PostSummary[]> {
  if (!shouldUseMysqlContent()) return readPostsIndexJson();
  try {
    await ensureMysqlReady();
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT id, slug, route, title, excerpt, featured_image, featured_alt, reading_minutes, view_count, seo_json, published_at, modified_at FROM posts ORDER BY published_at DESC"
    );
    if (!rows.length) return readPostsIndexJson();

    const [pcRows] = await pool.query<RowDataPacket[]>(
      `SELECT pc.post_id, c.id, c.name, c.slug FROM post_categories pc
       INNER JOIN categories c ON c.id = pc.category_id`
    );
    const [ptRows] = await pool.query<RowDataPacket[]>(
      `SELECT pt.post_id, t.id, t.name, t.slug FROM post_tags pt
       INNER JOIN tags t ON t.id = pt.tag_id`
    );

    const catsByPost = new Map<number, { id: number; name: string; slug: string }[]>();
    for (const r of pcRows) {
      const list = catsByPost.get(r.post_id) || [];
      list.push({ id: r.id, name: r.name, slug: r.slug });
      catsByPost.set(r.post_id, list);
    }
    const tagsByPost = new Map<number, { id: number; name: string; slug: string }[]>();
    for (const r of ptRows) {
      const list = tagsByPost.get(r.post_id) || [];
      list.push({ id: r.id, name: r.name, slug: r.slug });
      tagsByPost.set(r.post_id, list);
    }

    return rows.map((row) => {
      const seo = parseJsonField<{ title?: string; description?: string }>(row.seo_json, {});
      return {
        id: row.id,
        slug: row.slug,
        route: row.route,
        title: row.title,
        date: row.published_at ? new Date(row.published_at).toISOString() : "",
        modified: row.modified_at ? new Date(row.modified_at).toISOString() : "",
        categories: catsByPost.get(row.id) || [],
        tags: tagsByPost.get(row.id) || [],
        featuredImage: row.featured_image,
        featuredAlt: row.featured_alt,
        excerpt: row.excerpt,
        readingMinutes: row.reading_minutes,
        viewCount: Number(row.view_count || 0),
        seoTitle: seo.title || row.title,
        seoDescription: seo.description || row.excerpt,
      };
    });
  } catch {
    return readPostsIndexJson();
  }
}

export async function fetchTaxonomiesFromDb(): Promise<{
  categories: TaxonomyTerm[];
  tags: TaxonomyTerm[];
}> {
  if (!shouldUseMysqlContent()) return readTaxonomiesJson();
  try {
    await ensureMysqlReady();
    const pool = getPool();
    const [catRows] = await pool.query<RowDataPacket[]>("SELECT * FROM categories ORDER BY name ASC");
    const [tagRows] = await pool.query<RowDataPacket[]>("SELECT * FROM tags ORDER BY name ASC");
    if (!catRows.length && !tagRows.length) return readTaxonomiesJson();

    return {
      categories: catRows.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        count: c.post_count,
        description: c.description,
        link: c.canonical,
        route: c.route,
        seoTitle: c.seo_title,
        seoDescription: c.seo_description,
        canonical: c.canonical,
      })),
      tags: tagRows.map((t) => ({
        id: t.id,
        name: t.name,
        slug: t.slug,
        count: t.post_count,
        description: t.description,
        link: t.canonical,
        route: t.route,
        seoTitle: t.seo_title,
        seoDescription: t.seo_description,
        canonical: t.canonical,
      })),
    };
  } catch {
    return readTaxonomiesJson();
  }
}

export async function fetchSiteConfigFromDb(): Promise<SiteConfig> {
  const fallback = readSiteConfigJson();
  if (!shouldUseMysqlContent()) return fallback;
  try {
    await ensureMysqlReady();
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT setting_value FROM site_settings WHERE setting_key = 'site_config' LIMIT 1"
    );
    const row = rows[0];
    if (!row) return fallback;
    const parsed = parseJsonField<Partial<SiteConfig>>(row.setting_value, {});
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

export async function getPostViews(slug: string): Promise<number> {
  if (!shouldUseMysqlContent()) {
    return getPostViewCountJson(slug);
  }
  try {
    await ensureMysqlReady();
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT view_count FROM posts WHERE slug = ? LIMIT 1",
      [slug]
    );
    return Number(rows[0]?.view_count || 0);
  } catch {
    return getPostViewCountJson(slug);
  }
}

export async function incrementPostViews(slug: string): Promise<number> {
  if (!shouldUseMysqlContent()) {
    return incrementPostViewCountJson(slug);
  }
  try {
    await ensureMysqlReady();
    const pool = getPool();
    await pool.execute(
      "UPDATE posts SET view_count = view_count + 1 WHERE slug = ?",
      [slug]
    );
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT view_count FROM posts WHERE slug = ? LIMIT 1",
      [slug]
    );
    return Number(rows[0]?.view_count || 0);
  } catch {
    return incrementPostViewCountJson(slug);
  }
}
