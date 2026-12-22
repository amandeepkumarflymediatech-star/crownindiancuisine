import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  isAdminConfigured,
  isAdminRequestAuthorized,
  verifyAdminPassword,
} from "@/lib/admin-auth";
import { getDbStatusSummary } from "@/lib/admin-db.server";

export async function GET(request: Request) {
  const configured = isAdminConfigured();
  const authenticated = await isAdminRequestAuthorized(request);
  const db = authenticated ? await getDbStatusSummary() : null;
  return NextResponse.json({ configured, authenticated, db });
}

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      {
        error:
          "ADMIN_PASSWORD (or ADMIN_API_KEY) is not configured in .env.local.",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as { password?: string };
    const password = (body.password || "").trim();
    if (!verifyAdminPassword(password)) {
      return NextResponse.json(
        { error: "Invalid admin password." },
        { status: 401 }
      );
    }

    const proto = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      .trim()
      .toLowerCase();
    const isHttps = proto === "https" || request.url.startsWith("https://");

    const token = createSessionToken();
    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(ADMIN_COOKIE_NAME);
  return res;
}
