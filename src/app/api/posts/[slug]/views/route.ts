import { NextResponse } from "next/server";
import { getPostViews, incrementPostViews } from "@/lib/content.server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const views = await getPostViews(slug);
  return NextResponse.json({ slug, views });
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const views = await incrementPostViews(slug);
  return NextResponse.json({ slug, views });
}
