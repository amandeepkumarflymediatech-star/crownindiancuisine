import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminRequestAuthorized } from "@/lib/admin-auth";
import {
  deletePageInDb,
  fetchAllPagesForAdmin,
  upsertPageInDb,
} from "@/lib/admin-db.server";
import { fetchPageFromDb } from "@/lib/content.server";
import { isDatabaseConfigured } from "@/lib/db";
import type { PageSeo } from "@/lib/data";
import { site } from "@/lib/site";

export async function GET(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");
  if (slug) {
    const page = await fetchPageFromDb(slug);
    if (!page) {
      return NextResponse.json({ error: "Page not found" }, { status: 404 });
    }
    return NextResponse.json({ page });
  }

  const pages = await fetchAllPagesForAdmin();
  return NextResponse.json({
    pages,
    source: isDatabaseConfigured() ? "mysql" : "json",
  });
}

export async function POST(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      slug?: string;
      route?: string;
      wpTitle?: string;
      html?: string;
      seo?: Partial<PageSeo>;
      faqs?: { question: string; answer: string; answerHtml: string }[];
      robotsText?: string;
      jsonLdRaw?: string;
    };

    const wpTitle = (body.wpTitle || "").trim();
    const rawSlug = (body.slug || wpTitle)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

    if (!wpTitle || !rawSlug) {
      return NextResponse.json(
        { error: "Page title and slug are required." },
        { status: 400 }
      );
    }

    const route =
      rawSlug === "home"
        ? "/"
        : body.route?.trim() || `/${rawSlug}/`;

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
      title: (body.seo?.title || wpTitle).trim(),
      description: (body.seo?.description || "").trim(),
      canonical: (body.seo?.canonical || `${site.url}${route}`).trim(),
      robots: robots.length ? robots : ["index, follow"],
      ogTitle: (body.seo?.ogTitle || body.seo?.title || wpTitle).trim(),
      ogDescription: (body.seo?.ogDescription || body.seo?.description || "").trim(),
      ogImage: (body.seo?.ogImage || "").trim(),
      jsonLd,
    };

    const id = await upsertPageInDb({
      slug: rawSlug,
      route,
      wpTitle,
      html: body.html || "",
      seo: seoPayload,
      faqs: Array.isArray(body.faqs) ? body.faqs : undefined,
    });

    revalidatePath(route);
    revalidatePath("/", "layout");
    revalidatePath("/sitemap.xml");
    revalidatePath("/llms.txt");

    return NextResponse.json({ ok: true, id, slug: rawSlug, route });
  } catch (err) {
    console.error("[Admin Pages POST Error]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save page." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");
  if (!slug || slug === "home") {
    return NextResponse.json(
      { error: "Cannot delete this page." },
      { status: 400 }
    );
  }

  const ok = await deletePageInDb(slug);
  if (!ok) {
    return NextResponse.json({ error: "Page not found." }, { status: 404 });
  }
  revalidatePath(`/${slug}/`);
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
  return NextResponse.json({ ok: true });
}
