import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminRequestAuthorized } from "@/lib/admin-auth";
import {
  deletePostInDb,
  upsertPostInDb,
  type PostWriteInput,
} from "@/lib/admin-db.server";
import {
  fetchPostBySlugFromDb,
  fetchPostsIndexFromDb,
  fetchTaxonomiesFromDb,
} from "@/lib/content.server";
import { site } from "@/lib/site";

export async function GET(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");
  if (slug) {
    const post = await fetchPostBySlugFromDb(slug);
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }
    return NextResponse.json({ post });
  }

  const [posts, taxonomies] = await Promise.all([
    fetchPostsIndexFromDb(),
    fetchTaxonomiesFromDb(),
  ]);
  return NextResponse.json({ posts, categories: taxonomies.categories });
}

export async function POST(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<PostWriteInput> & {
      seoTitle?: string;
      seoDescription?: string;
      canonical?: string;
      robots?: string;
      ogTitle?: string;
      ogDescription?: string;
      ogImage?: string;
      jsonLdRaw?: string;
    };

    const rawTitle = (body.title || "").trim();
    const rawSlug = (body.slug || rawTitle)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 180)
      .replace(/-+$/g, "");

    if (!rawTitle || !rawSlug) {
      return NextResponse.json(
        { error: "Title and valid slug are required." },
        { status: 400 }
      );
    }
    const title = rawTitle;

    let jsonLd: Record<string, unknown>[] = [];
    if (body.jsonLdRaw?.trim()) {
      try {
        const parsed = JSON.parse(body.jsonLdRaw);
        jsonLd = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        return NextResponse.json(
          { error: "Custom JSON-LD must be valid JSON." },
          { status: 400 }
        );
      }
    } else if (Array.isArray(body.seo?.jsonLd)) {
      jsonLd = body.seo.jsonLd;
    }

    const robotsStr = (body.robots || "index, follow").trim();
    const robots = robotsStr
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const seoTitle = (body.seoTitle || body.seo?.title || title).trim();
    const seoDesc = (
      body.seoDescription ||
      body.seo?.description ||
      body.excerpt ||
      ""
    ).trim();
    const featImg = (
      body.featuredImage || "/media/wp-content/uploads/2023/11/logonrew-1.png"
    ).trim();

    const postId = await upsertPostInDb({
      id: body.id ? Number(body.id) : undefined,
      title,
      slug: rawSlug,
      excerpt: (body.excerpt || "").trim(),
      articleHtml: body.articleHtml || "",
      featuredImage: featImg,
      featuredAlt: (body.featuredAlt || title).trim(),
      authorName: (body.authorName || site.name).trim(),
      date: body.date ? String(body.date).trim() : undefined,
      readingMinutes:
        body.readingMinutes !== undefined && body.readingMinutes !== null && Number(body.readingMinutes) > 0
          ? Number(body.readingMinutes)
          : undefined,
      viewCount:
        body.viewCount !== undefined && body.viewCount !== null
          ? Number(body.viewCount)
          : undefined,
      faqs: Array.isArray(body.faqs) ? body.faqs : undefined,
      categoryIds: Array.isArray(body.categoryIds)
        ? body.categoryIds.map(Number).filter((n) => !Number.isNaN(n))
        : [],
      tagNames: Array.isArray(body.tagNames) ? body.tagNames : [],
      seo: {
        title: seoTitle,
        description: seoDesc,
        canonical: (body.canonical || `${site.url}/${rawSlug}/`).trim(),
        robots: robots.length ? robots : ["index, follow"],
        ogTitle: (body.ogTitle || seoTitle).trim(),
        ogDescription: (body.ogDescription || seoDesc).trim(),
        ogImage: (body.ogImage || featImg).trim(),
        jsonLd,
      },
    });

    revalidatePath("/blog/");
    revalidatePath(`/${rawSlug}/`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/llms.txt");
    revalidatePath("/", "layout");

    return NextResponse.json({ ok: true, id: postId, slug: rawSlug });
  } catch (err) {
    console.error("[Admin Posts POST Error]", err);
    const msg =
      err instanceof Error ? err.message : "Failed to save blog post.";
    const status = msg.includes("already uses the slug") ? 409 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  const slugParam = searchParams.get("slug");
  if (!id || Number.isNaN(id)) {
    return NextResponse.json({ error: "Valid post id is required." }, { status: 400 });
  }

  const result = await deletePostInDb(id);
  if (!result.ok) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  const slug = result.slug || slugParam;
  revalidatePath("/blog/");
  if (slug) revalidatePath(`/${slug}/`);
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
  return NextResponse.json({ ok: true });
}
