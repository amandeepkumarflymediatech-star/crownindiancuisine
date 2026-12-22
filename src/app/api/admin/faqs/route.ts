import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminRequestAuthorized } from "@/lib/admin-auth";
import {
  fetchAllPageFaqsForAdmin,
  updatePageFaqsInDb,
} from "@/lib/admin-db.server";
import type { PageFaq } from "@/lib/data";

export async function GET(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pages = await fetchAllPageFaqsForAdmin();
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");
  if (slug) {
    const found = pages.find((p) => p.slug === slug);
    if (!found) {
      return NextResponse.json({ error: "Page not found" }, { status: 404 });
    }
    return NextResponse.json({ page: found });
  }

  return NextResponse.json({ pages });
}

export async function PUT(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      slug?: string;
      faqs?: PageFaq[];
    };
    const slug = (body.slug || "").trim();
    if (!slug || !Array.isArray(body.faqs)) {
      return NextResponse.json(
        { error: "Page slug and faqs array are required." },
        { status: 400 }
      );
    }

    const result = await updatePageFaqsInDb(slug, body.faqs);
    if (!result.ok) {
      return NextResponse.json({ error: "Page not found." }, { status: 404 });
    }

    if (result.route) revalidatePath(result.route);
    revalidatePath("/", "layout");

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[Admin FAQs PUT Error]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save FAQs." },
      { status: 500 }
    );
  }
}
