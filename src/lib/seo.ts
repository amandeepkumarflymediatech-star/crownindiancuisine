import type { Metadata } from "next";
import { site, type PageSeo } from "./data";

export function buildMetadata(seo: Partial<PageSeo>, routePath: string): Metadata {
  const canonicalPath = routePath === "/" ? "/" : routePath.endsWith("/") ? routePath : `${routePath}/`;
  const canonical = seo.canonical || `${site.url}${canonicalPath}`;
  const title = seo.title || site.name;
  const description = seo.description || site.tagline;
  const ogTitle = seo.ogTitle || title;
  const ogDescription = seo.ogDescription || description;
  const ogImage = seo.ogImage
    ? seo.ogImage.startsWith("http")
      ? seo.ogImage
      : `${site.url}${seo.ogImage}`
    : `${site.url}${site.logo}`;

  const robotsStr = (seo.robots || []).join(", ").toLowerCase();
  const noIndex = robotsStr.includes("noindex");
  const noFollow = robotsStr.includes("nofollow");

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    robots: {
      index: !noIndex,
      follow: !noFollow,
      googleBot: {
        index: !noIndex,
        follow: !noFollow,
        "max-image-preview": "large",
      },
    },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: canonical,
      siteName: site.name,
      locale: "en_AU",
      type: "website",
      images: [{ url: ogImage }],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      images: [ogImage],
    },
  };
}
