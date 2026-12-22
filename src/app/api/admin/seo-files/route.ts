import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminRequestAuthorized } from "@/lib/admin-auth";
import {
  buildDynamicLlmsTxt,
  fetchSeoFilesConfigFromDb,
  getDefaultRobotsTxt,
  saveSeoFilesConfigToDb,
  type SeoFilesConfig,
} from "@/lib/seo-files.server";

export async function GET(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const [config, llmsPreview] = await Promise.all([
    fetchSeoFilesConfigFromDb(),
    buildDynamicLlmsTxt(),
  ]);
  return NextResponse.json({
    config,
    defaultRobotsTxt: getDefaultRobotsTxt(),
    llmsPreview,
  });
}

export async function PUT(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<SeoFilesConfig>;
    const saved = await saveSeoFilesConfigToDb({
      robotsTxt: body.robotsTxt || getDefaultRobotsTxt(),
      llmsMode: body.llmsMode === "custom" ? "custom" : "auto",
      llmsCustom: body.llmsCustom || "",
      llmsExtraNotes: body.llmsExtraNotes || "",
    });
    revalidatePath("/robots.txt");
    revalidatePath("/llms.txt");
    revalidatePath("/llms.text");
    revalidatePath("/sitemap.xml");
    const llmsPreview = await buildDynamicLlmsTxt();
    return NextResponse.json({ ok: true, config: saved, llmsPreview });
  } catch (err) {
    console.error("[Admin SEO Files PUT Error]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save SEO files." },
      { status: 500 }
    );
  }
}
