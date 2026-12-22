import type { RowDataPacket } from "mysql2/promise";
import { getPool, isDatabaseConfigured } from "./db";
import {
  readAllPagesJson,
  readMenuJson,
  readPostDetailJson,
  readPostsIndexJson,
  readSiteConfigJson,
  readTaxonomiesJson,
} from "./json-store.server";

declare global {
  var __crownMysqlReadyPromise: Promise<void> | undefined;
}

function toMysqlDate(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 19).replace("T", " ");
}

async function createAndSeedIfEmpty(): Promise<void> {
  const pool = getPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS site_settings (
      setting_key VARCHAR(100) NOT NULL,
      setting_value JSON NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (setting_key)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS pages (
      id INT NOT NULL,
      slug VARCHAR(191) NOT NULL,
      route VARCHAR(191) NOT NULL,
      wp_title VARCHAR(255) NOT NULL,
      seo_json JSON NOT NULL,
      headings_json JSON NOT NULL,
      forms_json JSON NOT NULL,
      faqs_json JSON NOT NULL,
      media_json JSON NOT NULL,
      sections_json JSON NOT NULL,
      html LONGTEXT NOT NULL,
      markdown LONGTEXT NOT NULL,
      plain_text LONGTEXT NOT NULL,
      published_at DATETIME NULL,
      modified_at DATETIME NULL,
      PRIMARY KEY (id),
      UNIQUE KEY uniq_pages_slug (slug),
      KEY idx_pages_route (route)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS posts (
      id INT NOT NULL,
      slug VARCHAR(191) NOT NULL,
      route VARCHAR(255) NOT NULL,
      title VARCHAR(500) NOT NULL,
      excerpt TEXT NOT NULL,
      article_html LONGTEXT NOT NULL,
      featured_image VARCHAR(500) NOT NULL,
      featured_alt VARCHAR(500) NOT NULL,
      author_name VARCHAR(191) NOT NULL,
      reading_minutes INT NOT NULL DEFAULT 1,
      view_count INT NOT NULL DEFAULT 0,
      faqs_json JSON NULL,
      seo_json JSON NOT NULL,
      published_at DATETIME NULL,
      modified_at DATETIME NULL,
      PRIMARY KEY (id),
      UNIQUE KEY uniq_posts_slug (slug),
      KEY idx_posts_published (published_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  const [vcCol] = await pool.query<RowDataPacket[]>(
    "SHOW COLUMNS FROM posts LIKE 'view_count'"
  );
  if (vcCol.length === 0) {
    await pool.query("ALTER TABLE posts ADD COLUMN view_count INT NOT NULL DEFAULT 0");
  }
  const [fqCol] = await pool.query<RowDataPacket[]>(
    "SHOW COLUMNS FROM posts LIKE 'faqs_json'"
  );
  if (fqCol.length === 0) {
    await pool.query("ALTER TABLE posts ADD COLUMN faqs_json JSON NULL");
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id INT NOT NULL,
      slug VARCHAR(191) NOT NULL,
      name VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      route VARCHAR(255) NOT NULL,
      post_count INT NOT NULL DEFAULT 0,
      seo_title VARCHAR(255) NOT NULL,
      seo_description TEXT NOT NULL,
      canonical VARCHAR(500) NOT NULL,
      PRIMARY KEY (id),
      UNIQUE KEY uniq_categories_slug (slug)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS tags (
      id INT NOT NULL,
      slug VARCHAR(191) NOT NULL,
      name VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      route VARCHAR(255) NOT NULL,
      post_count INT NOT NULL DEFAULT 0,
      seo_title VARCHAR(255) NOT NULL,
      seo_description TEXT NOT NULL,
      canonical VARCHAR(500) NOT NULL,
      PRIMARY KEY (id),
      UNIQUE KEY uniq_tags_slug (slug)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS post_categories (
      post_id INT NOT NULL,
      category_id INT NOT NULL,
      PRIMARY KEY (post_id, category_id),
      KEY idx_pc_category (category_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS post_tags (
      post_id INT NOT NULL,
      tag_id INT NOT NULL,
      PRIMARY KEY (post_id, tag_id),
      KEY idx_pt_tag (tag_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS menu_deals (
      id INT NOT NULL AUTO_INCREMENT,
      sort_order INT NOT NULL DEFAULT 0,
      deal_group VARCHAR(120) NOT NULL,
      label VARCHAR(120) NOT NULL,
      title VARCHAR(255) NOT NULL,
      price VARCHAR(64) NOT NULL,
      lines_json JSON NOT NULL,
      PRIMARY KEY (id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS menu_categories (
      id INT NOT NULL AUTO_INCREMENT,
      slug VARCHAR(191) NOT NULL,
      name VARCHAR(255) NOT NULL,
      sort_order INT NOT NULL DEFAULT 0,
      PRIMARY KEY (id),
      UNIQUE KEY uniq_menu_cat_slug (slug)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS menu_items (
      id INT NOT NULL AUTO_INCREMENT,
      category_id INT NOT NULL,
      sort_order INT NOT NULL DEFAULT 0,
      name VARCHAR(255) NOT NULL,
      price VARCHAR(64) NOT NULL,
      description TEXT NOT NULL,
      image VARCHAR(500) NULL,
      alt VARCHAR(500) NOT NULL,
      tags_json JSON NOT NULL,
      PRIMARY KEY (id),
      KEY idx_menu_items_cat (category_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // Auto-seed site_config if missing
  const [[cfgRow]] = await pool.query<RowDataPacket[]>(
    "SELECT COUNT(*) AS c FROM site_settings WHERE setting_key = 'site_config'"
  );
  if (Number(cfgRow?.c || 0) === 0) {
    const siteData = readSiteConfigJson();
    await pool.execute(
      "INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES ('site_config', ?)",
      [JSON.stringify(siteData)]
    );
  }

  // Auto-seed pages if empty
  const [[pCount]] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) AS c FROM pages");
  if (Number(pCount?.c || 0) === 0) {
    const allPages = Object.values(readAllPagesJson());
    for (const p of allPages) {
      await pool.execute(
        `INSERT IGNORE INTO pages
          (id, slug, route, wp_title, seo_json, headings_json, forms_json, faqs_json, media_json, sections_json, html, markdown, plain_text, published_at, modified_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.id,
          p.slug,
          p.route,
          p.wpTitle,
          JSON.stringify(p.seo || {}),
          JSON.stringify(p.headings || {}),
          JSON.stringify(p.forms || []),
          JSON.stringify(p.faqs || []),
          JSON.stringify(p.media || []),
          JSON.stringify(p.sections || []),
          p.html || "",
          p.markdown || "",
          p.text || "",
          toMysqlDate(p.date),
          toMysqlDate(p.modified),
        ]
      );
    }
  }

  // Auto-seed taxonomies if empty
  const [[catCount]] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) AS c FROM categories");
  if (Number(catCount?.c || 0) === 0) {
    const tax = readTaxonomiesJson();
    for (const c of tax.categories) {
      await pool.execute(
        `INSERT IGNORE INTO categories (id, slug, name, description, route, post_count, seo_title, seo_description, canonical)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [c.id, c.slug, c.name, c.description || "", c.route, c.count || 0, c.seoTitle || "", c.seoDescription || "", c.canonical || ""]
      );
    }
    for (const t of tax.tags) {
      await pool.execute(
        `INSERT IGNORE INTO tags (id, slug, name, description, route, post_count, seo_title, seo_description, canonical)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [t.id, t.slug, t.name, t.description || "", t.route, t.count || 0, t.seoTitle || "", t.seoDescription || "", t.canonical || ""]
      );
    }
  }

  // Auto-seed posts if empty
  const [[postCount]] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) AS c FROM posts");
  if (Number(postCount?.c || 0) === 0) {
    const postsIdx = readPostsIndexJson();
    for (const summary of postsIdx) {
      const post = readPostDetailJson(summary.slug);
      if (!post) continue;
      await pool.execute(
        `INSERT IGNORE INTO posts
          (id, slug, route, title, excerpt, article_html, featured_image, featured_alt, author_name, reading_minutes, seo_json, published_at, modified_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          post.id,
          post.slug,
          post.route,
          post.title,
          post.excerpt || "",
          post.articleHtml || "",
          post.featuredImage || "",
          post.featuredAlt || "",
          post.author?.name || "Crown Indian Cuisine",
          post.readingMinutes || 1,
          JSON.stringify(post.seo || {}),
          toMysqlDate(post.date),
          toMysqlDate(post.modified),
        ]
      );
      for (const c of post.categories || []) {
        await pool.execute(
          "INSERT IGNORE INTO post_categories (post_id, category_id) VALUES (?, ?)",
          [post.id, c.id]
        );
      }
      for (const t of post.tags || []) {
        await pool.execute(
          "INSERT IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)",
          [post.id, t.id]
        );
      }
    }
  }

  // Auto-seed menu if empty
  const [[menuCatCount]] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) AS c FROM menu_categories");
  if (Number(menuCatCount?.c || 0) === 0) {
    const menuData = readMenuJson();
    for (let i = 0; i < menuData.deals.length; i++) {
      const d = menuData.deals[i];
      await pool.execute(
        `INSERT INTO menu_deals (sort_order, deal_group, label, title, price, lines_json)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [i, d.group, d.label, d.title, d.price || "", JSON.stringify(d.lines || [])]
      );
    }
    for (let ci = 0; ci < menuData.categories.length; ci++) {
      const cat = menuData.categories[ci];
      const [res] = await pool.execute<RowDataPacket[] & { insertId: number }>(
        "INSERT IGNORE INTO menu_categories (slug, name, sort_order) VALUES (?, ?, ?)",
        [cat.id, cat.name, ci]
      );
      const catId = (res as unknown as { insertId: number }).insertId;
      if (catId) {
        for (let ii = 0; ii < cat.items.length; ii++) {
          const item = cat.items[ii];
          await pool.execute(
            `INSERT INTO menu_items (category_id, sort_order, name, price, description, image, alt, tags_json)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              catId,
              ii,
              item.name,
              item.price || "",
              item.description || "",
              item.image || null,
              item.alt || item.name,
              JSON.stringify(item.tags || []),
            ]
          );
        }
      }
    }
  }
}

export async function ensureMysqlReady(): Promise<void> {
  if (!isDatabaseConfigured()) return;
  if (!globalThis.__crownMysqlReadyPromise) {
    globalThis.__crownMysqlReadyPromise = createAndSeedIfEmpty().catch((err) => {
      globalThis.__crownMysqlReadyPromise = undefined;
      throw err;
    });
  }
  await globalThis.__crownMysqlReadyPromise;
}
