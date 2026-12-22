import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminRequestAuthorized } from "@/lib/admin-auth";
import {
  deleteMenuCategoryInDb,
  deleteMenuDealInDb,
  deleteMenuItemInDb,
  fetchMenuAdminFromDb,
  upsertMenuCategoryInDb,
  upsertMenuDealInDb,
  upsertMenuItemInDb,
} from "@/lib/admin-db.server";
import { isDatabaseConfigured } from "@/lib/db";

export async function GET(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await fetchMenuAdminFromDb();
  return NextResponse.json({
    ...data,
    source: isDatabaseConfigured() ? "mysql" : "json",
  });
}

export async function POST(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const kind = body.kind as "category" | "item" | "deal";

    if (kind === "category") {
      const name = (body.name || "").trim();
      const slug = (body.slug || name)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-|-$/g, "");
      if (!name || !slug) {
        return NextResponse.json({ error: "Category name required." }, { status: 400 });
      }
      const id = await upsertMenuCategoryInDb({
        id: body.id ? Number(body.id) : undefined,
        name,
        slug,
        sortOrder: Number(body.sortOrder || 0),
      });
      revalidatePath("/our-menu/");
      revalidatePath("/llms.txt");
      return NextResponse.json({ ok: true, id });
    }

    if (kind === "item") {
      const name = (body.name || "").trim();
      const categoryId = Number(body.categoryId);
      if (!name || !categoryId) {
        return NextResponse.json(
          { error: "Dish name and category are required." },
          { status: 400 }
        );
      }
      const id = await upsertMenuItemInDb({
        id: body.id ? Number(body.id) : undefined,
        categoryId,
        name,
        price: (body.price || "").trim(),
        description: (body.description || "").trim(),
        image: body.image?.trim() || null,
        alt: (body.alt || name).trim(),
        tags: Array.isArray(body.tags) ? body.tags : [],
        sortOrder: Number(body.sortOrder || 0),
      });
      revalidatePath("/our-menu/");
      revalidatePath("/llms.txt");
      return NextResponse.json({ ok: true, id });
    }

    if (kind === "deal") {
      const title = (body.title || "").trim();
      if (!title) {
        return NextResponse.json({ error: "Deal title required." }, { status: 400 });
      }
      const id = await upsertMenuDealInDb({
        id: body.id ? Number(body.id) : undefined,
        group: (body.group || "DEALS").trim(),
        label: (body.label || "Special Deal").trim(),
        title,
        price: (body.price || "").trim(),
        lines: Array.isArray(body.lines) ? body.lines : [],
        sortOrder: Number(body.sortOrder || 0),
      });
      revalidatePath("/our-menu/");
      revalidatePath("/llms.txt");
      return NextResponse.json({ ok: true, id });
    }

    return NextResponse.json({ error: "Unknown kind." }, { status: 400 });
  } catch (err) {
    console.error("[Admin Menu POST Error]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Menu save failed." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind");
  const id = Number(searchParams.get("id"));
  if (!id || Number.isNaN(id)) {
    return NextResponse.json({ error: "Valid id required." }, { status: 400 });
  }

  if (kind === "category") await deleteMenuCategoryInDb(id);
  else if (kind === "item") await deleteMenuItemInDb(id);
  else if (kind === "deal") await deleteMenuDealInDb(id);
  else return NextResponse.json({ error: "Invalid kind." }, { status: 400 });

  revalidatePath("/our-menu/");
  revalidatePath("/llms.txt");
  return NextResponse.json({ ok: true });
}
