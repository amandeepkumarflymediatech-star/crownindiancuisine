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
    hasMenu: `${base}/our-menu/`,
    acceptsReservations: "True",
    hasMap: "https://www.google.com/maps/search/?api=1&query=316+Crown+St+Wollongong+NSW+2500",
    geo: {
      "@type": "GeoCoordinates",
      latitude: -34.42654,
      longitude: 150.88914,
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "11:30",
        closes: "15:00",
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Saturday", "Sunday"],
        opens: "09:00",
        closes: "15:00",
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens: "16:30",
        closes: "21:30",
      },
    ],
    potentialAction: {
      "@type": "ReserveAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${base}/book-a-table/`,
        actionPlatform: [
          "http://schema.org/DesktopWebPlatform",
          "http://schema.org/MobileWebPlatform",
        ],
      },
      result: {
        "@type": "Reservation",
        name: "Table Reservation at Crown Indian Cuisine",
      },
    },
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
