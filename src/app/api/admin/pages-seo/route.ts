import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminRequestAuthorized } from "@/lib/admin-auth";
import {
  fetchAllPagesForAdmin,
  updatePageSeoInDb,
} from "@/lib/admin-db.server";
import { isDatabaseConfigured } from "@/lib/db";
import type { PageSeo } from "@/lib/data";

export async function GET(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pages = await fetchAllPagesForAdmin();
  return NextResponse.json({
    pages,
    source: isDatabaseConfigured() ? "mysql" : "json",
  });
}

export async function PUT(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      slug?: string;
      route?: string;
      seo?: Partial<PageSeo>;
      robotsText?: string;
      jsonLdRaw?: string;
    };

    const slug = (body.slug || "").trim();
    if (!slug) {
      return NextResponse.json({ error: "Page slug is required." }, { status: 400 });
    }

    let jsonLd: Record<string, unknown>[] = [];
    if (body.jsonLdRaw?.trim()) {
      try {
        const parsed = JSON.parse(body.jsonLdRaw);
        jsonLd = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        return NextResponse.json(
          { error: "JSON-LD schema must be valid JSON." },
          { status: 400 }
        );
      }
    } else if (Array.isArray(body.seo?.jsonLd)) {
      jsonLd = body.seo.jsonLd;
    }

    const robots = (body.robotsText || "index, follow")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const seoPayload: PageSeo = {
      title: (body.seo?.title || "").trim(),
      description: (body.seo?.description || "").trim(),
      canonical: (body.seo?.canonical || "").trim(),
      robots: robots.length ? robots : ["index, follow"],
      ogTitle: (body.seo?.ogTitle || body.seo?.title || "").trim(),
      ogDescription: (body.seo?.ogDescription || body.seo?.description || "").trim(),
      ogImage: (body.seo?.ogImage || "").trim(),
      jsonLd,
    };

    const updated = await updatePageSeoInDb(slug, seoPayload);
    if (!updated) {
      return NextResponse.json({ error: "Page not found." }, { status: 404 });
    }

    if (body.route) revalidatePath(body.route);
    revalidatePath("/", "layout");
    revalidatePath("/sitemap.xml");

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[Admin Pages SEO PUT Error]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update page SEO." },
      { status: 500 }
    );
  }
}
