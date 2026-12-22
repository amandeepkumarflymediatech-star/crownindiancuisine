import fs from "node:fs";
import path from "node:path";
import type { PostDetail } from "./data";

export function getPostBySlug(slug: string): PostDetail | null {
  const safeSlug = slug.replace(/[^a-zA-Z0-9_-]/g, "");
  const filePath = path.join(process.cwd(), "src", "data", "posts", `${safeSlug}.json`);
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as PostDetail;
}
