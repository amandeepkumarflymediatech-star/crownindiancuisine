import type { MetadataRoute } from "next";
import {
  fetchAllPagesFromDb,
  fetchPostsIndexFromDb,
  fetchSiteConfigFromDb,
  fetchTaxonomiesFromDb,
} from "@/lib/content.server";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [siteConfig, allPages, postsIndex, taxonomies] = await Promise.all([
    fetchSiteConfigFromDb(),
    fetchAllPagesFromDb(),
    fetchPostsIndexFromDb(),
    fetchTaxonomiesFromDb(),
  ]);

  const base = siteConfig.url.replace(/\/$/, "");

  const pageEntries: MetadataRoute.Sitemap = allPages
    .filter((p) => !(p.seo?.robots || []).join(",").toLowerCase().includes("noindex"))
    .map((p) => ({
      url: `${base}${p.route}`,
      lastModified: p.modified ? new Date(p.modified) : new Date(),
      changeFrequency: p.route === "/" ? "weekly" : "monthly",
      priority: p.route === "/" ? 1.0 : p.route === "/our-menu/" ? 0.9 : 0.8,
    }));

  const postEntries: MetadataRoute.Sitemap = postsIndex.map((post) => ({
    url: `${base}${post.route}`,
    lastModified: post.modified ? new Date(post.modified) : new Date(post.date),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const categoryEntries: MetadataRoute.Sitemap = taxonomies.categories.map((cat) => ({
    url: `${base}${cat.route}`,
    changeFrequency: "weekly",
    priority: 0.5,
  }));

  const tagEntries: MetadataRoute.Sitemap = taxonomies.tags.map((tag) => ({
    url: `${base}${tag.route}`,
    changeFrequency: "monthly",
    priority: 0.4,
  }));

  return [...pageEntries, ...postEntries, ...categoryEntries, ...tagEntries];
}
