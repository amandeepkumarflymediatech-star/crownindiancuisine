import fs from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

function toMysqlDate(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 19).replace("T", " ");
}

function getSslConfig() {
  const raw = (process.env.MYSQL_SSL || "").trim().toLowerCase();
  if (raw !== "true" && raw !== "1" && raw !== "required") return undefined;
  const rejectUnauthorized =
    (process.env.MYSQL_SSL_REJECT_UNAUTHORIZED || "true").trim().toLowerCase() !==
    "false";
  return { rejectUnauthorized };
}

async function openMysqlConnection() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  const ssl = getSslConfig();
  const allowPublicKeyRetrieval =
    (process.env.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL || "").trim().toLowerCase() ===
    "true";
  const connectTimeout = Math.max(
    1000,
    Number(process.env.MYSQL_CONNECT_TIMEOUT || "15000") || 15000
  );

  if (databaseUrl) {
    console.log("Connecting to MySQL via DATABASE_URL...");
    return mysql.createConnection({
      uri: databaseUrl,
      multipleStatements: true,
      connectTimeout,
      ...(allowPublicKeyRetrieval ? { allowPublicKeyRetrieval: true } : {}),
      ...(ssl ? { ssl } : {}),
    });
  }

  const host = process.env.MYSQL_HOST || "127.0.0.1";
  const port = Number(process.env.MYSQL_PORT || "3306");
  const user = process.env.MYSQL_USER || "root";
  const password = process.env.MYSQL_PASSWORD ?? "";
  const database = process.env.MYSQL_DATABASE || "crown_indian_cuisine";

  console.log(`Connecting to MySQL at ${host}:${port} (db: ${database}) as ${user}...`);

  try {
    // Prefer connecting directly to the target database (required for WHM/cPanel users
    // who do not have CREATE DATABASE privileges).
    return await mysql.createConnection({
      host,
      port,
      user,
      password,
      database,
      multipleStatements: true,
      connectTimeout,
      ...(allowPublicKeyRetrieval ? { allowPublicKeyRetrieval: true } : {}),
      ...(ssl ? { ssl } : {}),
    });
  } catch (err) {
    if (err && (err.code === "ER_BAD_DB_ERROR" || err.errno === 1049)) {
      console.log(`Database "${database}" does not exist yet; attempting CREATE DATABASE...`);
      const conn = await mysql.createConnection({
        host,
        port,
        user,
        password,
        multipleStatements: true,
        connectTimeout,
        ...(allowPublicKeyRetrieval ? { allowPublicKeyRetrieval: true } : {}),
        ...(ssl ? { ssl } : {}),
      });
      await conn.query(
        `CREATE DATABASE IF NOT EXISTS \`${database.replace(/`/g, "")}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
      await conn.changeUser({ database });
      return conn;
    }
    throw err;
  }
}

async function main() {
  const root = process.cwd();
  loadEnvFile(path.join(root, ".env.local"));
  loadEnvFile(path.join(root, ".env"));

  const database = process.env.MYSQL_DATABASE || "(from DATABASE_URL)";
  const conn = await openMysqlConnection();

  // 1. Apply table schema (strip CREATE DATABASE / USE so WHM/cPanel users succeed)
  let schemaSql = fs.readFileSync(path.join(root, "database", "schema.sql"), "utf8");
  schemaSql = schemaSql
    .replace(/CREATE\s+DATABASE\s+IF\s+NOT\s+EXISTS[\s\S]*?;/gi, "")
    .replace(/USE\s+`?[^`;]+`?\s*;/gi, "")
    .trim();
  await conn.query(schemaSql);
  console.log(`Schema ensured on database "${database}".`);

  // 2. Seed site_settings + global_scripts
  const siteData = JSON.parse(fs.readFileSync(path.join(root, "src", "data", "site.json"), "utf8"));
  await conn.execute(
    `INSERT INTO site_settings (setting_key, setting_value)
     VALUES ('site_config', ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
    [JSON.stringify(siteData)]
  );
  await conn.execute(
    `INSERT IGNORE INTO site_settings (setting_key, setting_value)
     VALUES ('global_scripts', ?)`,
    [JSON.stringify({ headerScripts: "", footerScripts: "" })]
  );

  // 3. Seed pages
  const pagesData = JSON.parse(fs.readFileSync(path.join(root, "src", "data", "pages.json"), "utf8"));
  const pageList = Object.values(pagesData);
  for (const p of pageList) {
    await conn.execute(
      `INSERT INTO pages
        (id, slug, route, wp_title, seo_json, headings_json, forms_json, faqs_json, media_json, sections_json, html, markdown, plain_text, published_at, modified_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        route = VALUES(route), wp_title = VALUES(wp_title), seo_json = VALUES(seo_json),
        headings_json = VALUES(headings_json), forms_json = VALUES(forms_json), faqs_json = VALUES(faqs_json),
        media_json = VALUES(media_json), sections_json = VALUES(sections_json),
        html = VALUES(html), markdown = VALUES(markdown), plain_text = VALUES(plain_text),
        modified_at = VALUES(modified_at)`,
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
  console.log(`Seeded ${pageList.length} pages.`);

  // 4. Seed categories & tags
  const taxonomies = JSON.parse(fs.readFileSync(path.join(root, "src", "data", "taxonomies.json"), "utf8"));
  for (const c of taxonomies.categories) {
    await conn.execute(
      `INSERT INTO categories (id, slug, name, description, route, post_count, seo_title, seo_description, canonical)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        name = VALUES(name), description = VALUES(description), route = VALUES(route),
        post_count = VALUES(post_count), seo_title = VALUES(seo_title),
        seo_description = VALUES(seo_description), canonical = VALUES(canonical)`,
      [c.id, c.slug, c.name, c.description || "", c.route, c.count || 0, c.seoTitle || "", c.seoDescription || "", c.canonical || ""]
    );
  }
  for (const t of taxonomies.tags) {
    await conn.execute(
      `INSERT INTO tags (id, slug, name, description, route, post_count, seo_title, seo_description, canonical)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        name = VALUES(name), description = VALUES(description), route = VALUES(route),
        post_count = VALUES(post_count), seo_title = VALUES(seo_title),
        seo_description = VALUES(seo_description), canonical = VALUES(canonical)`,
      [t.id, t.slug, t.name, t.description || "", t.route, t.count || 0, t.seoTitle || "", t.seoDescription || "", t.canonical || ""]
    );
  }
  console.log(`Seeded ${taxonomies.categories.length} categories and ${taxonomies.tags.length} tags.`);

  // 5. Seed posts + relations
  const postsDir = path.join(root, "src", "data", "posts");
  const postFiles = fs.readdirSync(postsDir).filter((f) => f.endsWith(".json"));
  for (const pf of postFiles) {
    const post = JSON.parse(fs.readFileSync(path.join(postsDir, pf), "utf8"));
    await conn.execute(
      `INSERT INTO posts
        (id, slug, route, title, excerpt, article_html, featured_image, featured_alt, author_name, reading_minutes, seo_json, published_at, modified_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        route = VALUES(route), title = VALUES(title), excerpt = VALUES(excerpt),
        article_html = VALUES(article_html), featured_image = VALUES(featured_image),
        featured_alt = VALUES(featured_alt), author_name = VALUES(author_name),
        reading_minutes = VALUES(reading_minutes), seo_json = VALUES(seo_json),
        modified_at = VALUES(modified_at)`,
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

    await conn.execute("DELETE FROM post_categories WHERE post_id = ?", [post.id]);
    for (const c of post.categories || []) {
      await conn.execute(
        "INSERT IGNORE INTO post_categories (post_id, category_id) VALUES (?, ?)",
        [post.id, c.id]
      );
    }

    await conn.execute("DELETE FROM post_tags WHERE post_id = ?", [post.id]);
    for (const t of post.tags || []) {
      await conn.execute(
        "INSERT IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)",
        [post.id, t.id]
      );
    }
  }
  console.log(`Seeded ${postFiles.length} blog posts.`);

  // 6. Seed menu deals, categories & items
  const menuData = JSON.parse(fs.readFileSync(path.join(root, "src", "data", "menu.json"), "utf8"));
  await conn.query("DELETE FROM menu_deals");
  for (let i = 0; i < menuData.deals.length; i++) {
    const d = menuData.deals[i];
    await conn.execute(
      `INSERT INTO menu_deals (sort_order, deal_group, label, title, price, lines_json)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [i, d.group, d.label, d.title, d.price || "", JSON.stringify(d.lines || [])]
    );
  }

  await conn.query("DELETE FROM menu_items");
  await conn.query("DELETE FROM menu_categories");
  let itemCount = 0;
  for (let ci = 0; ci < menuData.categories.length; ci++) {
    const cat = menuData.categories[ci];
    const [res] = await conn.execute(
      `INSERT INTO menu_categories (slug, name, sort_order) VALUES (?, ?, ?)`,
      [cat.id, cat.name, ci]
    );
    const catId = res.insertId;
    for (let ii = 0; ii < cat.items.length; ii++) {
      const item = cat.items[ii];
      await conn.execute(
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
      itemCount++;
    }
  }
  console.log(`Seeded ${menuData.deals.length} deals, ${menuData.categories.length} menu categories, ${itemCount} menu items.`);

  await conn.end();
  console.log("MySQL seed complete!");
}

main().catch((err) => {
  console.error("MySQL seed failed:", err.message);
  process.exit(1);
});
