import { NextResponse } from "next/server";
import { buildDynamicRobotsTxt } from "@/lib/seo-files.server";

export const dynamic = "force-dynamic";

export async function GET() {
  const content = await buildDynamicRobotsTxt();
  return new NextResponse(content, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
