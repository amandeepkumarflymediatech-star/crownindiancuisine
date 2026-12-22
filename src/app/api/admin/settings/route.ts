import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminRequestAuthorized } from "@/lib/admin-auth";
import { saveSiteConfigToDb } from "@/lib/admin-db.server";
import { fetchSiteConfigFromDb } from "@/lib/content.server";
import type { SiteConfig } from "@/lib/site";

export async function GET(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const config = await fetchSiteConfigFromDb();
  return NextResponse.json({ config });
}

export async function PUT(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { config?: SiteConfig };
    if (!body.config) {
      return NextResponse.json({ error: "Missing config payload." }, { status: 400 });
    }
    await saveSiteConfigToDb(body.config);
    revalidatePath("/", "layout");
    revalidatePath("/llms.txt");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[Admin Settings PUT Error]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save settings." },
      { status: 500 }
    );
  }
}
