import type { RowDataPacket } from "mysql2/promise";
import { getPool, isDatabaseConfigured } from "./db";
import { ensureMysqlReady } from "./mysql-bootstrap.server";
import { readSeoFilesJson, writeSeoFilesJson } from "./json-store.server";
import {
  fetchAllPagesFromDb,
  fetchMenuFromDb,
  fetchPostsIndexFromDb,
  fetchSiteConfigFromDb,
  fetchTaxonomiesFromDb,
} from "./content.server";
import { site as defaultSite } from "./site";

export interface SeoFilesConfig {
  robotsTxt: string;
  llmsMode: "auto" | "custom";
  llmsCustom: string;
  llmsExtraNotes: string;
}

export function getDefaultRobotsTxt(siteUrl = defaultSite.url): string {
  const base = siteUrl.replace(/\/$/, "");
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /admin/",
    "",
    `Sitemap: ${base}/sitemap.xml`,
    `# LLMs context: ${base}/llms.txt`,
  ].join("\n");
}

export async function fetchSeoFilesConfigFromDb(): Promise<SeoFilesConfig> {
  const localSaved = readSeoFilesJson();
  const fallback: SeoFilesConfig = {
    robotsTxt: localSaved?.robotsTxt?.trim() ? localSaved.robotsTxt : getDefaultRobotsTxt(),
    llmsMode: localSaved?.llmsMode === "custom" ? "custom" : "auto",
    llmsCustom: localSaved?.llmsCustom || "",
    llmsExtraNotes: localSaved?.llmsExtraNotes || "",
  };

  if (!isDatabaseConfigured()) return fallback;
  try {
    await ensureMysqlReady();
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT setting_value FROM site_settings WHERE setting_key = 'seo_files' LIMIT 1"
    );
    const row = rows[0];
    if (!row) return fallback;
    const val =
      typeof row.setting_value === "string"
        ? JSON.parse(row.setting_value)
        : row.setting_value;
    return {
      robotsTxt: val?.robotsTxt?.trim() ? val.robotsTxt : fallback.robotsTxt,
      llmsMode: val?.llmsMode === "custom" ? "custom" : "auto",
      llmsCustom: val?.llmsCustom || "",
      llmsExtraNotes: val?.llmsExtraNotes || "",
    };
  } catch {
    return fallback;
  }
}

export async function saveSeoFilesConfigToDb(
  cfg: SeoFilesConfig
): Promise<SeoFilesConfig> {
  const payload: SeoFilesConfig = {
    robotsTxt: cfg.robotsTxt || getDefaultRobotsTxt(),
    llmsMode: cfg.llmsMode === "custom" ? "custom" : "auto",
    llmsCustom: cfg.llmsCustom || "",
    llmsExtraNotes: cfg.llmsExtraNotes || "",
  };
  if (!isDatabaseConfigured()) {
    writeSeoFilesJson(payload);
    return payload;
  }
  await ensureMysqlReady();
  const pool = getPool();
  await pool.execute(
    `INSERT INTO site_settings (setting_key, setting_value)
     VALUES ('seo_files', ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
    [JSON.stringify(payload)]
  );
  return payload;
}

export async function buildDynamicRobotsTxt(): Promise<string> {
  const [siteConfig, seoFiles] = await Promise.all([
    fetchSiteConfigFromDb(),
    fetchSeoFilesConfigFromDb(),
  ]);
  const text = seoFiles.robotsTxt?.trim()
    ? seoFiles.robotsTxt
    : getDefaultRobotsTxt(siteConfig.url);
  return text.endsWith("\n") ? text : `${text}\n`;
}

export async function buildDynamicLlmsTxt(): Promise<string> {
  const [siteConfig, seoFiles, allPages, menu, posts, taxonomies] =
    await Promise.all([
      fetchSiteConfigFromDb(),
      fetchSeoFilesConfigFromDb(),
      fetchAllPagesFromDb(),
      fetchMenuFromDb(),
      fetchPostsIndexFromDb(),
      fetchTaxonomiesFromDb(),
    ]);

  if (seoFiles.llmsMode === "custom" && seoFiles.llmsCustom.trim()) {
    return seoFiles.llmsCustom.endsWith("\n")
      ? seoFiles.llmsCustom
      : `${seoFiles.llmsCustom}\n`;
  }

  const base = siteConfig.url.replace(/\/$/, "");
  const indexablePages = allPages.filter(
    (p) => !(p.seo?.robots || []).join(",").toLowerCase().includes("noindex")
  );

  const lines: string[] = [
    `# ${siteConfig.name}`,
    "",
    `> ${siteConfig.tagline} Located at ${siteConfig.address}. Phone: ${siteConfig.phoneDisplay}. Email: ${siteConfig.email}. Online Ordering: ${siteConfig.orderOnlineUrl}`,
    "",
    "## Business Information",
    `- Website: ${base}/`,
    `- Address: ${siteConfig.address}`,
    `- Phone: ${siteConfig.phoneDisplay} (${siteConfig.phone})`,
    `- Email: ${siteConfig.email}`,
    `- Order Online: ${siteConfig.orderOnlineUrl}`,
    ...siteConfig.hours.map((h) => `- Hours (${h.days}): ${h.slots.join(", ")}`),
    `- Sitemap: ${base}/sitemap.xml`,
    `- Robots: ${base}/robots.txt`,
    "",
    `## Key Pages (${indexablePages.length})`,
    ...indexablePages.map((p) => {
      const desc = p.seo?.description ? `: ${p.seo.description}` : "";
      return `- [${p.wpTitle}](${base}${p.route})${desc}`;
    }),
    "",
    `## Menu & Deals (${menu.categories.length} Categories, ${menu.deals.length} Value Deals)`,
    ...menu.deals.map(
      (d) => `- ${d.group} — ${d.title} (${d.price}): ${d.lines.join(", ")}`
    ),
    ...menu.categories.map(
      (c) =>
        `- [${c.name}](${base}/our-menu/#${c.id}): ${c.items.length} items (e.g. ${c.items
          .slice(0, 4)
          .map((i) => `${i.name}${i.price ? ` ${i.price}` : ""}`)
          .join(", ")})`
    ),
    "",
    `## Blog Categories (${taxonomies.categories.length})`,
    ...taxonomies.categories
      .filter((c) => c.count > 0)
      .map((c) => `- [${c.name}](${base}${c.route}) (${c.count} articles)`),
    "",
    `## Recent Blog Articles (${posts.length} total)`,
    ...posts.slice(0, 40).map((post) => {
      const desc = post.seoDescription ? `: ${post.seoDescription}` : "";
      return `- [${post.title}](${base}${post.route})${desc}`;
    }),
  ];

  if (seoFiles.llmsExtraNotes.trim()) {
    lines.push("", "## Additional Notes", seoFiles.llmsExtraNotes.trim());
  }

  return lines.join("\n") + "\n";
}
