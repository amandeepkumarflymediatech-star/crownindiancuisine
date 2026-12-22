import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminRequestAuthorized } from "@/lib/admin-auth";
import {
  fetchGlobalScriptsFromDb,
  saveGlobalScriptsToDb,
} from "@/lib/admin-db.server";

export async function GET(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const scripts = await fetchGlobalScriptsFromDb();
  return NextResponse.json(scripts);
}

export async function PUT(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      headerScripts?: string;
      footerScripts?: string;
    };
    const saved = await saveGlobalScriptsToDb({
      headerScripts: body.headerScripts || "",
      footerScripts: body.footerScripts || "",
    });
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, ...saved });
  } catch (err) {
    console.error("[Admin Scripts PUT Error]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save scripts." },
      { status: 500 }
    );
  }
}
