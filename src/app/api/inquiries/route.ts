import { NextResponse } from "next/server";
import { isDatabaseConfigured, listInquiries } from "@/lib/db";

export async function GET(request: Request) {
  const adminKey = process.env.ADMIN_API_KEY?.trim();
  if (!adminKey) {
    return NextResponse.json(
      { error: "ADMIN_API_KEY is not configured in .env.local." },
      { status: 503 }
    );
  }

  const provided =
    request.headers.get("x-admin-key") ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    "";

  if (provided !== adminKey) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "MySQL is not configured in .env.local." },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const limit = Number(searchParams.get("limit") || "50");
  const variant = searchParams.get("variant") || undefined;

  const inquiries = await listInquiries(limit, variant);
  return NextResponse.json({ count: inquiries.length, inquiries });
}
