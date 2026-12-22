import { NextResponse } from "next/server";
import { isAdminRequestAuthorized } from "@/lib/admin-auth";
import { updateInquiryStatusInDb } from "@/lib/admin-db.server";
import { isDatabaseConfigured, listInquiries } from "@/lib/db";

export async function GET(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ inquiries: [], configured: false });
  }

  try {
    const { searchParams } = new URL(request.url);
    const variant = searchParams.get("variant") || undefined;
    const inquiries = await listInquiries(100, variant);
    return NextResponse.json({ inquiries, configured: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error", inquiries: [] },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "MySQL not configured." }, { status: 503 });
  }

  try {
    const body = (await request.json()) as {
      id?: number;
      status?: "new" | "confirmed" | "archived";
    };
    if (!body.id || !body.status || !["new", "confirmed", "archived"].includes(body.status)) {
      return NextResponse.json({ error: "Invalid id or status." }, { status: 400 });
    }
    const ok = await updateInquiryStatusInDb(Number(body.id), body.status);
    return NextResponse.json({ ok });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed." },
      { status: 500 }
    );
  }
}
