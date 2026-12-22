import {
  fetchMenuFromDb,
  fetchPageFromDb,
  fetchPostBySlugFromDb,
  fetchSiteConfigFromDb,
} from "./content.server";
import { syncFaqJsonLd } from "./json-store.server";
import type { SiteConfig } from "./site";

function buildRestaurantSchema(siteConfig: SiteConfig): Record<string, unknown> {
  const base = siteConfig.url.replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: siteConfig.name,
    url: `${base}/`,
    telephone: siteConfig.phoneDisplay,
    email: siteConfig.email,
    servesCuisine: "Indian",
    priceRange: "$$",
    address: {
      "@type": "PostalAddress",
      streetAddress: "316 Crown St",
      addressLocality: "Wollongong",
      addressRegion: "NSW",
      postalCode: "2500",
      addressCountry: "AU",
    },
    image: `${base}/media/wp-content/uploads/2026/10/crown-website-banner.jpg.jpeg`,
    sameAs: siteConfig.socials.map((s) => s.url),
  };
}

export async function resolveHeadSchemasForPath(
  pathname: string
): Promise<Record<string, unknown>[]> {
  const cleanPath = (pathname || "/").split("?")[0];
  if (
    cleanPath.startsWith("/admin") ||
    cleanPath.startsWith("/api") ||
    cleanPath.startsWith("/_next") ||
    cleanPath.startsWith("/media")
  ) {
    return [];
  }

  const normalized = cleanPath.replace(/^\/+|\/+$/g, "");
  const slug = normalized === "" ? "home" : normalized;

  // Skip archive paths like category/... or tag/...
  if (slug.startsWith("category/") || slug.startsWith("tag/")) {
    return [];
  }

  const [siteConfig, page] = await Promise.all([
    fetchSiteConfigFromDb(),
    fetchPageFromDb(slug),
  ]);

  if (page) {
    let faqs = page.faqs || [];
    if (slug === "our-menu" && faqs.length === 0) {
      const menu = await fetchMenuFromDb();
      faqs = menu.faqs || [];
    }
    const baseSchemas = syncFaqJsonLd(page.seo?.jsonLd, faqs);
    if (slug === "home") {
      return [buildRestaurantSchema(siteConfig), ...baseSchemas];
    }
    return baseSchemas;
  }

  // Try blog post at root /<slug>/
  if (!slug.includes("/")) {
    const post = await fetchPostBySlugFromDb(slug);
    if (post) {
      const base = siteConfig.url.replace(/\/$/, "");
      const articleSchema: Record<string, unknown> = {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: post.title,
        description: post.seo?.description || post.excerpt,
        datePublished: post.date,
        dateModified: post.modified,
        image: post.featuredImage.startsWith("http")
          ? post.featuredImage
          : `${base}${post.featuredImage}`,
        author: {
          "@type": "Organization",
          name: siteConfig.name,
        },
        publisher: {
          "@type": "Organization",
          name: siteConfig.name,
          logo: {
            "@type": "ImageObject",
            url: `${base}${siteConfig.logo}`,
          },
        },
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": post.seo?.canonical || `${base}${post.route}`,
        },
      };

      const extraSchemas = syncFaqJsonLd(post.seo?.jsonLd, post.faqs || []);
      return [articleSchema, ...extraSchemas];
    }
  }

  return [];
}
