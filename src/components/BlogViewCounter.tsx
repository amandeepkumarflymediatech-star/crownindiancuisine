"use client";

import { useEffect, useRef, useState } from "react";
import { Eye } from "lucide-react";

export function BlogViewCounter({
  slug,
  initialViews = 0,
}: {
  slug: string;
  initialViews?: number;
}) {
  const [views, setViews] = useState<number>(initialViews);
  const countedRef = useRef(false);

  useEffect(() => {
    if (countedRef.current || !slug) return;
    countedRef.current = true;

    fetch(`/api/posts/${encodeURIComponent(slug)}/views/`, {
      method: "POST",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.views === "number") {
          setViews(data.views);
        }
      })
      .catch(() => {
        // ignore network errors
      });
  }, [slug]);

  return (
    <span className="inline-flex items-center gap-1">
      <Eye className="w-3.5 h-3.5 text-[#f99a08]" />
      {views.toLocaleString()} {views === 1 ? "view" : "views"}
    </span>
  );
}
