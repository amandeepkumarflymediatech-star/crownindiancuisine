import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { getMysqlTargetInfo, getPool, isDatabaseConfigured } from "./db";
import { getStorageStatusSummary } from "./storage.server";

function useMysqlContent(): boolean {
  return isDatabaseConfigured() && process.env.USE_MYSQL_CONTENT !== "false";
}

function truncateStr(val: string, maxLen: number): string {
  const s = (val || "").trim();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}
import { ensureMysqlReady } from "./mysql-bootstrap.server";
import {
  deletePageJson,
  deletePostJson,
  readAllPagesJson,
  readGlobalScriptsJson,
  readMenuJson,
  syncFaqJsonLd,
  updatePageFaqsJson,
  updatePageSeoJson,
  upsertPageJson,
  upsertPostJson,
  writeGlobalScriptsJson,
  writeMenuJson,
  writeSiteConfigJson,
} from "./json-store.server";
import type { PageFaq, PageSeo, PostDetail } from "./data";
import type { SiteConfig } from "./site";

export interface GlobalScriptsConfig {
  headerScripts: string;
  footerScripts: string;
  updatedAt?: string;
}

export async function ensureSiteSettingsTable(): Promise<void> {
  const pool = getPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS site_settings (
      setting_key VARCHAR(100) NOT NULL,
      setting_value JSON NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (setting_key)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
}

export async function fetchGlobalScriptsFromDb(): Promise<GlobalScriptsConfig> {
  if (!useMysqlContent()) {
    return readGlobalScriptsJson();
  }
  try {
    await ensureMysqlReady();
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT setting_value, updated_at FROM site_settings WHERE setting_key = 'global_scripts' LIMIT 1"
    );
    const row = rows[0];
    if (!row) return readGlobalScriptsJson();
    const val =
      typeof row.setting_value === "string"
        ? JSON.parse(row.setting_value)
        : row.setting_value;
    return {
      headerScripts: val?.headerScripts || "",
      footerScripts: val?.footerScripts || "",
      updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
    };
  } catch {
    return readGlobalScriptsJson();
  }
}

export async function saveGlobalScriptsToDb(
  cfg: GlobalScriptsConfig
): Promise<GlobalScriptsConfig> {
  const payload = {
    headerScripts: cfg.headerScripts || "",
    footerScripts: cfg.footerScripts || "",
  };
  if (!useMysqlContent()) {
    writeGlobalScriptsJson(payload);
    if (isDatabaseConfigured()) {
      try {
        await ensureMysqlReady();
        const pool = getPool();
        await pool.execute(
          `INSERT INTO site_settings (setting_key, setting_value)
           VALUES ('global_scripts', ?)
           ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
          [JSON.stringify(payload)]
        );
      } catch {
        // best-effort MySQL sync when USE_MYSQL_CONTENT=false
      }
    }
    return { ...payload, updatedAt: new Date().toISOString() };
  }
  await ensureMysqlReady();
  const pool = getPool();
  await pool.execute(
    `INSERT INTO site_settings (setting_key, setting_value)
     VALUES ('global_scripts', ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
    [JSON.stringify(payload)]
  );
  try {
    writeGlobalScriptsJson(payload);
  } catch {
    // ignore read-only FS in serverless
  }
  return { ...payload, updatedAt: new Date().toISOString() };
}

export interface PostWriteInput {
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
}

async function upsertPostToMysql(input: PostWriteInput): Promise<number> {
  await ensureMysqlReady();
  const pool = getPool();
  const nowSql = new Date().toISOString().slice(0, 19).replace("T", " ");
  let publishedSql = nowSql;
  if (input.date && !Number.isNaN(Date.parse(input.date))) {
    publishedSql = new Date(input.date).toISOString().slice(0, 19).replace("T", " ");
  }
  const hasExplicitDate = Boolean(input.date && !Number.isNaN(Date.parse(input.date)));
  const words = (input.articleHtml || "")
    .replace(/<[^>]+>/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const readingMinutes =
    input.readingMinutes && input.readingMinutes > 0
      ? Math.round(input.readingMinutes)
      : Math.max(1, Math.ceil(words / 220));
  const safeSlug = truncateStr(input.slug, 185).replace(/-+$/g, "") || "blog-post";
  const route = truncateStr(`/${safeSlug}/`, 250);

  let postId = input.id;
  if (postId) {
    const [conflictRows] = await pool.query<RowDataPacket[]>(
      "SELECT id FROM posts WHERE slug = ? AND id <> ? LIMIT 1",
      [safeSlug, postId]
    );
    if (conflictRows[0]) {
      throw new Error(`A different blog post already uses the slug "/${safeSlug}/".`);
    }
  } else {
    const [existingSlug] = await pool.query<RowDataPacket[]>(
      "SELECT id FROM posts WHERE slug = ? LIMIT 1",
      [safeSlug]
    );
    if (existingSlug[0]) {
      postId = Number(existingSlug[0].id);
    } else {
      const [maxRows] = await pool.query<RowDataPacket[]>(
        "SELECT COALESCE(MAX(id), 10000) AS maxId FROM posts"
      );
      postId = Number(maxRows[0]?.maxId || 10000) + 1;
    }
  }

  const hasViewCount =
    typeof input.viewCount === "number" && !Number.isNaN(input.viewCount);
  const viewCountVal = hasViewCount ? Math.max(0, Math.floor(input.viewCount!)) : 0;

  const hasFaqs = Array.isArray(input.faqs);
  const cleanFaqs: PageFaq[] = hasFaqs
    ? input.faqs!.map((f) => ({
        question: f.question.trim(),
        answer: (f.answer || f.answerHtml || "")
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim(),
        answerHtml: (f.answerHtml || `<p>${f.answer}</p>`).trim(),
      }))
    : [];
  const nextSeo = hasFaqs
    ? { ...input.seo, jsonLd: syncFaqJsonLd(input.seo.jsonLd, cleanFaqs) }
    : input.seo;

  await pool.execute(
    `INSERT INTO posts
      (id, slug, route, title, excerpt, article_html, featured_image, featured_alt, author_name, reading_minutes, view_count, faqs_json, seo_json, published_at, modified_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       slug = VALUES(slug), route = VALUES(route), title = VALUES(title),
       excerpt = VALUES(excerpt), article_html = VALUES(article_html),
       featured_image = VALUES(featured_image), featured_alt = VALUES(featured_alt),
       author_name = VALUES(author_name), reading_minutes = VALUES(reading_minutes),
       ${hasExplicitDate ? "published_at = VALUES(published_at), " : ""}${hasViewCount ? "view_count = VALUES(view_count), " : ""}${hasFaqs ? "faqs_json = VALUES(faqs_json), " : ""}seo_json = VALUES(seo_json), modified_at = VALUES(modified_at)`,
    [
      postId,
      safeSlug,
      route,
      truncateStr(input.title, 495),
      input.excerpt || "",
      input.articleHtml || "",
      truncateStr(input.featuredImage, 495),
      truncateStr(input.featuredAlt || input.title, 495),
      truncateStr(input.authorName || "Crown Indian Cuisine", 185),
      readingMinutes,
      viewCountVal,
      JSON.stringify(cleanFaqs),
      JSON.stringify(nextSeo),
      publishedSql,
      nowSql,
    ]
  );

  // Sync categories (only valid category IDs so FK constraints never fail)
  await pool.execute("DELETE FROM post_categories WHERE post_id = ?", [postId]);
  if (input.categoryIds.length > 0) {
    const [validCats] = await pool.query<RowDataPacket[]>(
      "SELECT id FROM categories"
    );
    const validCatSet = new Set(validCats.map((c) => Number(c.id)));
    for (const catId of input.categoryIds) {
      if (!validCatSet.has(Number(catId))) continue;
      await pool.execute(
        "INSERT IGNORE INTO post_categories (post_id, category_id) VALUES (?, ?)",
        [postId, catId]
      );
    }
  }

  // Sync tags
  await pool.execute("DELETE FROM post_tags WHERE post_id = ?", [postId]);
  for (const rawName of input.tagNames) {
    const cleanName = truncateStr(rawName, 240);
    if (!cleanName) continue;
    const tagSlug = truncateStr(
      cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
      180
    );
    if (!tagSlug) continue;

    const [existing] = await pool.query<RowDataPacket[]>(
      "SELECT id FROM tags WHERE slug = ? LIMIT 1",
      [tagSlug]
    );
    let tagId: number;
    if (existing[0]) {
      tagId = existing[0].id;
    } else {
      const [maxTag] = await pool.query<RowDataPacket[]>(
        "SELECT COALESCE(MAX(id), 1000) AS maxId FROM tags"
      );
      tagId = Number(maxTag[0]?.maxId || 1000) + 1;
      await pool.execute(
        `INSERT INTO tags (id, slug, name, description, route, post_count, seo_title, seo_description, canonical)
         VALUES (?, ?, ?, '', ?, 1, ?, '', ?)`,
        [
          tagId,
          tagSlug,
          cleanName,
          truncateStr(`/tag/${tagSlug}/`, 250),
          truncateStr(`${cleanName} | Crown Indian Cuisine`, 250),
          truncateStr(`https://crownindiancuisine.com.au/tag/${tagSlug}/`, 495),
        ]
      );
    }

    await pool.execute(
      "INSERT IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)",
      [postId, tagId]
    );
  }

  return postId;
}

export async function upsertPostInDb(input: PostWriteInput): Promise<number> {
  if (!useMysqlContent()) {
    const jsonPostId = upsertPostJson(input);
    if (isDatabaseConfigured()) {
      try {
        await upsertPostToMysql({ ...input, id: input.id || jsonPostId });
      } catch {
        // best-effort MySQL sync when serving content from JSON store
      }
    }
    return jsonPostId;
  }

  const postId = await upsertPostToMysql(input);
  try {
    upsertPostJson({ ...input, id: postId });
  } catch {
    // ignore read-only FS in serverless
  }
  return postId;
}

export async function deletePostInDb(
  id: number
): Promise<{ ok: boolean; slug?: string }> {
  if (!useMysqlContent()) {
    const jsonRes = deletePostJson(id);
    if (isDatabaseConfigured()) {
      try {
        await ensureMysqlReady();
        const pool = getPool();
        await pool.execute("DELETE FROM post_categories WHERE post_id = ?", [id]);
        await pool.execute("DELETE FROM post_tags WHERE post_id = ?", [id]);
        await pool.execute("DELETE FROM posts WHERE id = ?", [id]);
      } catch {
        // best-effort sync
      }
    }
    return jsonRes;
  }
  await ensureMysqlReady();
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT slug FROM posts WHERE id = ? LIMIT 1",
    [id]
  );
  const slug = rows[0]?.slug as string | undefined;
  const [res] = await pool.execute<ResultSetHeader>(
    "DELETE FROM posts WHERE id = ?",
    [id]
  );
  await pool.execute("DELETE FROM post_categories WHERE post_id = ?", [id]);
  await pool.execute("DELETE FROM post_tags WHERE post_id = ?", [id]);
  try {
    deletePostJson(id);
  } catch {
    // ignore read-only FS
  }
  return { ok: res.affectedRows > 0, slug };
}

export async function fetchAllPagesForAdmin(): Promise<
  {
    id: number;
    slug: string;
    route: string;
    wpTitle: string;
    seo: PageSeo;
    modified: string;
  }[]
> {
  if (!useMysqlContent()) {
    return Object.values(readAllPagesJson())
      .map((p) => ({
        id: p.id,
        slug: p.slug,
        route: p.route,
        wpTitle: p.wpTitle,
        seo: p.seo,
        modified: p.modified,
      }))
      .sort((a, b) => a.route.localeCompare(b.route));
  }
  await ensureMysqlReady();
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT id, slug, route, wp_title, seo_json, modified_at FROM pages ORDER BY route ASC"
  );
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    route: r.route,
    wpTitle: r.wp_title,
    seo: typeof r.seo_json === "string" ? JSON.parse(r.seo_json) : r.seo_json,
    modified: r.modified_at ? new Date(r.modified_at).toISOString() : "",
  }));
}

export async function updatePageSeoInDb(
  slug: string,
  seo: PageSeo
): Promise<boolean> {
  if (!useMysqlContent()) {
    const ok = updatePageSeoJson(slug, seo);
    if (ok && isDatabaseConfigured()) {
      try {
        await ensureMysqlReady();
        const pool = getPool();
        const nowSql = new Date().toISOString().slice(0, 19).replace("T", " ");
        await pool.execute<ResultSetHeader>(
          "UPDATE pages SET seo_json = ?, modified_at = ? WHERE slug = ?",
          [JSON.stringify(seo), nowSql, slug]
        );
      } catch {
        // best-effort sync
      }
    }
    return ok;
  }
  await ensureMysqlReady();
  const pool = getPool();
  const nowSql = new Date().toISOString().slice(0, 19).replace("T", " ");
  const [res] = await pool.execute<ResultSetHeader>(
    "UPDATE pages SET seo_json = ?, modified_at = ? WHERE slug = ?",
    [JSON.stringify(seo), nowSql, slug]
  );
  try {
    updatePageSeoJson(slug, seo);
  } catch {
    // ignore read-only FS
  }
  return res.affectedRows > 0;
}

export async function fetchAllPageFaqsForAdmin(): Promise<
  {
    id: number;
    slug: string;
    route: string;
    wpTitle: string;
    faqs: PageFaq[];
  }[]
> {
  if (!useMysqlContent()) {
    return Object.values(readAllPagesJson())
      .map((p) => ({
        id: p.id,
        slug: p.slug,
        route: p.route,
        wpTitle: p.wpTitle,
        faqs: p.faqs || [],
      }))
      .sort((a, b) => a.route.localeCompare(b.route));
  }
  await ensureMysqlReady();
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT id, slug, route, wp_title, faqs_json FROM pages ORDER BY route ASC"
  );
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    route: r.route,
    wpTitle: r.wp_title,
    faqs: typeof r.faqs_json === "string" ? JSON.parse(r.faqs_json) : r.faqs_json || [],
  }));
}

export async function updatePageFaqsInDb(
  slug: string,
  faqs: PageFaq[]
): Promise<{ ok: boolean; route?: string }> {
  const cleanFaqs: PageFaq[] = faqs.map((f) => ({
    question: f.question.trim(),
    answer: (f.answer || f.answerHtml || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
    answerHtml: (f.answerHtml || `<p>${f.answer}</p>`).trim(),
  }));

  if (!useMysqlContent()) {
    const res = updatePageFaqsJson(slug, cleanFaqs);
    if (res.ok && isDatabaseConfigured()) {
      try {
        await ensureMysqlReady();
        const pool = getPool();
        const [rows] = await pool.query<RowDataPacket[]>(
          "SELECT seo_json FROM pages WHERE slug = ? LIMIT 1",
          [slug]
        );
        const currentSeo: PageSeo = rows[0]
          ? typeof rows[0].seo_json === "string"
            ? JSON.parse(rows[0].seo_json)
            : rows[0].seo_json || {}
          : ({} as PageSeo);
        const nextSeo = {
          ...currentSeo,
          jsonLd: syncFaqJsonLd(currentSeo.jsonLd, cleanFaqs),
        };
        const nowSql = new Date().toISOString().slice(0, 19).replace("T", " ");
        await pool.execute(
          "UPDATE pages SET faqs_json = ?, seo_json = ?, modified_at = ? WHERE slug = ?",
          [JSON.stringify(cleanFaqs), JSON.stringify(nextSeo), nowSql, slug]
        );
      } catch {
        // best-effort sync
      }
    }
    return res;
  }
  await ensureMysqlReady();
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT route, seo_json FROM pages WHERE slug = ? LIMIT 1",
    [slug]
  );
  const row = rows[0];
  if (!row) return { ok: false };

  const currentSeo: PageSeo =
    typeof row.seo_json === "string" ? JSON.parse(row.seo_json) : row.seo_json || {};
  const nextSeo: PageSeo = {
    ...currentSeo,
    jsonLd: syncFaqJsonLd(currentSeo.jsonLd, cleanFaqs),
  };

  const nowSql = new Date().toISOString().slice(0, 19).replace("T", " ");
  await pool.execute(
    "UPDATE pages SET faqs_json = ?, seo_json = ?, modified_at = ? WHERE slug = ?",
    [JSON.stringify(cleanFaqs), JSON.stringify(nextSeo), nowSql, slug]
  );
  try {
    updatePageFaqsJson(slug, cleanFaqs);
  } catch {
    // ignore read-only FS
  }
  return { ok: true, route: row.route as string };
}

export async function upsertPageInDb(input: {
  id?: number;
  slug: string;
  route: string;
  wpTitle: string;
  html: string;
  seo: PageSeo;
  faqs?: PageFaq[];
}): Promise<number> {
  if (!isDatabaseConfigured()) {
    return upsertPageJson(input);
  }
  await ensureMysqlReady();
  const pool = getPool();
  const nowSql = new Date().toISOString().slice(0, 19).replace("T", " ");
  const plainText = input.html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const [existing] = await pool.query<RowDataPacket[]>(
    "SELECT id, faqs_json FROM pages WHERE slug = ? LIMIT 1",
    [input.slug]
  );

  const hasFaqs = Array.isArray(input.faqs);
  const cleanFaqs: PageFaq[] = hasFaqs
    ? input.faqs!.map((f) => ({
        question: f.question.trim(),
        answer: (f.answer || f.answerHtml || "")
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim(),
        answerHtml: (f.answerHtml || `<p>${f.answer}</p>`).trim(),
      }))
    : existing[0]
    ? typeof existing[0].faqs_json === "string"
      ? JSON.parse(existing[0].faqs_json)
      : existing[0].faqs_json || []
    : [];

  const nextSeo = hasFaqs
    ? { ...input.seo, jsonLd: syncFaqJsonLd(input.seo.jsonLd, cleanFaqs) }
    : input.seo;

  if (existing[0]) {
    const pageId = Number(existing[0].id);
    await pool.execute(
      `UPDATE pages
       SET route = ?, wp_title = ?, html = ?, plain_text = ?, faqs_json = ?, seo_json = ?, modified_at = ?
       WHERE id = ?`,
      [
        input.route,
        input.wpTitle,
        input.html,
        plainText,
        JSON.stringify(cleanFaqs),
        JSON.stringify(nextSeo),
        nowSql,
        pageId,
      ]
    );
    return pageId;
  }

  const [maxRows] = await pool.query<RowDataPacket[]>(
    "SELECT COALESCE(MAX(id), 10000) AS maxId FROM pages"
  );
  const newId = Number(maxRows[0]?.maxId || 10000) + 1;
  await pool.execute(
    `INSERT INTO pages
      (id, slug, route, wp_title, seo_json, headings_json, forms_json, faqs_json, media_json, sections_json, html, markdown, plain_text, published_at, modified_at)
     VALUES (?, ?, ?, ?, ?, '{}', '[]', ?, '[]', '[]', ?, '', ?, ?, ?)`,
    [
      newId,
      input.slug,
      input.route,
      input.wpTitle,
      JSON.stringify(nextSeo),
      JSON.stringify(cleanFaqs),
      input.html,
      plainText,
      nowSql,
      nowSql,
    ]
  );
  return newId;
}

export async function deletePageInDb(slug: string): Promise<boolean> {
  if (!isDatabaseConfigured()) {
    return deletePageJson(slug);
  }
  await ensureMysqlReady();
  const pool = getPool();
  const [res] = await pool.execute<ResultSetHeader>(
    "DELETE FROM pages WHERE slug = ?",
    [slug]
  );
  return res.affectedRows > 0;
}

export async function saveSiteConfigToDb(config: SiteConfig): Promise<void> {
  if (!isDatabaseConfigured()) {
    writeSiteConfigJson(config);
    return;
  }
  await ensureMysqlReady();
  const pool = getPool();
  await pool.execute(
    `INSERT INTO site_settings (setting_key, setting_value)
     VALUES ('site_config', ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
    [JSON.stringify(config)]
  );
}

export async function fetchMenuAdminFromDb() {
  if (!isDatabaseConfigured()) {
    const jsonMenu = readMenuJson();
    return {
      deals: jsonMenu.deals.map((d, di) => ({ id: di + 1, sortOrder: di, ...d })),
      categories: jsonMenu.categories.map((c, ci) => ({
        id: ci + 1,
        slug: c.id,
        name: c.name,
        sortOrder: ci,
      })),
      items: jsonMenu.categories.flatMap((c, ci) =>
        c.items.map((item, ii) => ({
          id: ci * 1000 + ii + 1,
          categoryId: ci + 1,
          sortOrder: ii,
          ...item,
        }))
      ),
    };
  }
  await ensureMysqlReady();
  const pool = getPool();
  const [deals] = await pool.query<RowDataPacket[]>(
    "SELECT * FROM menu_deals ORDER BY sort_order ASC, id ASC"
  );
  const [categories] = await pool.query<RowDataPacket[]>(
    "SELECT * FROM menu_categories ORDER BY sort_order ASC, id ASC"
  );
  const [items] = await pool.query<RowDataPacket[]>(
    "SELECT * FROM menu_items ORDER BY sort_order ASC, id ASC"
  );
  return {
    deals: deals.map((d) => ({
      id: d.id as number,
      sortOrder: d.sort_order as number,
      group: d.deal_group as string,
      label: d.label as string,
      title: d.title as string,
      price: d.price as string,
      lines: typeof d.lines_json === "string" ? JSON.parse(d.lines_json) : d.lines_json,
    })),
    categories: categories.map((c) => ({
      id: c.id as number,
      slug: c.slug as string,
      name: c.name as string,
      sortOrder: c.sort_order as number,
    })),
    items: items.map((i) => ({
      id: i.id as number,
      categoryId: i.category_id as number,
      sortOrder: i.sort_order as number,
      name: i.name as string,
      price: i.price as string,
      description: i.description as string,
      image: i.image as string | null,
      alt: i.alt as string,
      tags: typeof i.tags_json === "string" ? JSON.parse(i.tags_json) : i.tags_json,
    })),
  };
}

export async function upsertMenuCategoryInDb(input: {
  id?: number;
  name: string;
  slug: string;
  sortOrder?: number;
}) {
  if (!isDatabaseConfigured()) {
    const m = readMenuJson();
    if (input.id && m.categories[input.id - 1]) {
      m.categories[input.id - 1].name = input.name;
      m.categories[input.id - 1].id = input.slug;
      writeMenuJson(m);
      return input.id;
    }
    m.categories.push({ id: input.slug, name: input.name, items: [] });
    writeMenuJson(m);
    return m.categories.length;
  }
  await ensureMysqlReady();
  const pool = getPool();
  if (input.id) {
    await pool.execute(
      "UPDATE menu_categories SET name = ?, slug = ?, sort_order = ? WHERE id = ?",
      [input.name, input.slug, input.sortOrder ?? 0, input.id]
    );
    return input.id;
  }
  const [res] = await pool.execute<ResultSetHeader>(
    "INSERT INTO menu_categories (name, slug, sort_order) VALUES (?, ?, ?)",
    [input.name, input.slug, input.sortOrder ?? 99]
  );
  return res.insertId;
}

export async function deleteMenuCategoryInDb(id: number) {
  if (!isDatabaseConfigured()) {
    const m = readMenuJson();
    m.categories = m.categories.filter((_, idx) => idx + 1 !== id);
    writeMenuJson(m);
    return;
  }
  await ensureMysqlReady();
  const pool = getPool();
  await pool.execute("DELETE FROM menu_categories WHERE id = ?", [id]);
}

export async function upsertMenuItemInDb(input: {
  id?: number;
  categoryId: number;
  name: string;
  price: string;
  description: string;
  image: string | null;
  alt: string;
  tags: string[];
  sortOrder?: number;
}) {
  if (!isDatabaseConfigured()) {
    const m = readMenuJson();
    const catIdx = input.categoryId - 1;
    if (!m.categories[catIdx]) throw new Error("Category not found");
    const dish = {
      name: input.name,
      price: input.price,
      description: input.description,
      image: input.image,
      alt: input.alt || input.name,
      tags: input.tags || [],
    };
    if (input.id) {
      const oldCatIdx = Math.floor((input.id - 1) / 1000);
      const oldItemIdx = (input.id - 1) % 1000;
      if (oldCatIdx === catIdx && m.categories[catIdx].items[oldItemIdx]) {
        m.categories[catIdx].items[oldItemIdx] = dish;
      } else {
        if (m.categories[oldCatIdx]) {
          m.categories[oldCatIdx].items.splice(oldItemIdx, 1);
        }
        m.categories[catIdx].items.push(dish);
      }
      writeMenuJson(m);
      return input.id;
    }
    m.categories[catIdx].items.push(dish);
    writeMenuJson(m);
    return catIdx * 1000 + m.categories[catIdx].items.length;
  }
  await ensureMysqlReady();
  const pool = getPool();
  if (input.id) {
    await pool.execute(
      `UPDATE menu_items
       SET category_id = ?, name = ?, price = ?, description = ?, image = ?, alt = ?, tags_json = ?, sort_order = ?
       WHERE id = ?`,
      [
        input.categoryId,
        input.name,
        input.price,
        input.description,
        input.image || null,
        input.alt || input.name,
        JSON.stringify(input.tags || []),
        input.sortOrder ?? 0,
        input.id,
      ]
    );
    return input.id;
  }
  const [res] = await pool.execute<ResultSetHeader>(
    `INSERT INTO menu_items (category_id, sort_order, name, price, description, image, alt, tags_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.categoryId,
      input.sortOrder ?? 99,
      input.name,
      input.price,
      input.description,
      input.image || null,
      input.alt || input.name,
      JSON.stringify(input.tags || []),
    ]
  );
  return res.insertId;
}

export async function deleteMenuItemInDb(id: number) {
  if (!isDatabaseConfigured()) {
    const m = readMenuJson();
    const catIdx = Math.floor((id - 1) / 1000);
    const itemIdx = (id - 1) % 1000;
    if (m.categories[catIdx]?.items[itemIdx]) {
      m.categories[catIdx].items.splice(itemIdx, 1);
      writeMenuJson(m);
    }
    return;
  }
  await ensureMysqlReady();
  const pool = getPool();
  await pool.execute("DELETE FROM menu_items WHERE id = ?", [id]);
}

export async function upsertMenuDealInDb(input: {
  id?: number;
  group: string;
  label: string;
  title: string;
  price: string;
  lines: string[];
  sortOrder?: number;
}) {
  if (!isDatabaseConfigured()) {
    const m = readMenuJson();
    const deal = {
      group: input.group,
      label: input.label,
      title: input.title,
      price: input.price,
      lines: input.lines || [],
    };
    if (input.id && m.deals[input.id - 1]) {
      m.deals[input.id - 1] = deal;
      writeMenuJson(m);
      return input.id;
    }
    m.deals.push(deal);
    writeMenuJson(m);
    return m.deals.length;
  }
  await ensureMysqlReady();
  const pool = getPool();
  if (input.id) {
    await pool.execute(
      `UPDATE menu_deals SET deal_group = ?, label = ?, title = ?, price = ?, lines_json = ?, sort_order = ? WHERE id = ?`,
      [
        input.group,
        input.label,
        input.title,
        input.price,
        JSON.stringify(input.lines || []),
        input.sortOrder ?? 0,
        input.id,
      ]
    );
    return input.id;
  }
  const [res] = await pool.execute<ResultSetHeader>(
    `INSERT INTO menu_deals (sort_order, deal_group, label, title, price, lines_json)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      input.sortOrder ?? 99,
      input.group,
      input.label,
      input.title,
      input.price,
      JSON.stringify(input.lines || []),
    ]
  );
  return res.insertId;
}

export async function deleteMenuDealInDb(id: number) {
  if (!isDatabaseConfigured()) {
    const m = readMenuJson();
    m.deals = m.deals.filter((_, idx) => idx + 1 !== id);
    writeMenuJson(m);
    return;
  }
  await ensureMysqlReady();
  const pool = getPool();
  await pool.execute("DELETE FROM menu_deals WHERE id = ?", [id]);
}

export async function updateInquiryStatusInDb(
  id: number,
  status: "new" | "confirmed" | "archived"
): Promise<boolean> {
  const pool = getPool();
  const [res] = await pool.execute<ResultSetHeader>(
    "UPDATE inquiries SET status = ? WHERE id = ?",
    [status, id]
  );
  return res.affectedRows > 0;
}

export async function getDbStatusSummary() {
  const storage = getStorageStatusSummary();
  if (!isDatabaseConfigured()) {
    return { configured: false, connected: false, counts: null, storage };
  }
  const target = getMysqlTargetInfo();
  try {
    await ensureMysqlReady();
    const pool = getPool();
    const [[pCount]] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) AS c FROM pages");
    const [[postCount]] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) AS c FROM posts");
    const [[inqCount]] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) AS c FROM inquiries");
    const [[menuCount]] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) AS c FROM menu_items");
    return {
      configured: true,
      connected: true,
      useMysqlContent: process.env.USE_MYSQL_CONTENT !== "false",
      target,
      storage,
      counts: {
        pages: Number(pCount?.c || 0),
        posts: Number(postCount?.c || 0),
        inquiries: Number(inqCount?.c || 0),
        menuItems: Number(menuCount?.c || 0),
      },
    };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      target,
      storage,
      error: err instanceof Error ? err.message : "Database error",
      counts: null,
    };
  }
}

export type { PostDetail };
