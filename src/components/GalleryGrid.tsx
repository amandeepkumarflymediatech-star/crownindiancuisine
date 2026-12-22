"use client";

import { useState, useEffect } from "react";
import { X, ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";

export interface GalleryPhoto {
  src: string;
  alt?: string;
}

export function GalleryGrid({
  images,
  columns = 3,
  liveStyle = false,
}: {
  images: GalleryPhoto[];
  columns?: 2 | 3 | 4;
  liveStyle?: boolean;
}) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (selectedIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedIdx(null);
      if (e.key === "ArrowRight") setSelectedIdx((i) => (i === null ? null : (i + 1) % images.length));
      if (e.key === "ArrowLeft") setSelectedIdx((i) => (i === null ? null : (i - 1 + images.length) % images.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedIdx, images.length]);

  const gridCols =
    columns === 4
      ? "grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
      : columns === 2
      ? "grid-cols-1 sm:grid-cols-2"
      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <>
      <div className={`grid ${gridCols} ${liveStyle ? "gap-[15px]" : "gap-5"}`}>
        {images.map((img, i) => (
          <button
            key={`${img.src}-${i}`}
            type="button"
            onClick={() => setSelectedIdx(i)}
            className={
              liveStyle
                ? "group relative aspect-square rounded-[10px] overflow-hidden bg-gray-100 cursor-pointer text-left"
                : "group relative aspect-[4/3] rounded-[10px] overflow-hidden bg-white p-1.5 border border-amber-200/70 shadow-[0_0_10px_0_rgba(0,0,0,0.14)] hover:border-[#f99a08] hover:shadow-[0_0_14px_0_rgba(249,154,8,0.45)] transition-all cursor-pointer text-left"
            }
          >
            <div
              className={
                liveStyle
                  ? "relative w-full h-full overflow-hidden"
                  : "relative w-full h-full rounded-[6px] overflow-hidden bg-gray-100"
              }
            >
              <img
                src={img.src}
                alt={img.alt || `Crown Indian Cuisine photo ${i + 1}`}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center">
                <ZoomIn className="w-7 h-7 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>
          </button>
        ))}
      </div>

      {selectedIdx !== null && images[selectedIdx] && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setSelectedIdx(null)}
        >
          <button
            type="button"
            aria-label="Close"
            onClick={() => setSelectedIdx(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white"
          >
            <X className="w-6 h-6" />
          </button>

          <button
            type="button"
            aria-label="Previous"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedIdx((selectedIdx - 1 + images.length) % images.length);
            }}
            className="absolute left-4 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <div
            className="max-w-5xl max-h-[88vh] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={images[selectedIdx].src}
              alt={images[selectedIdx].alt || "Crown Indian Cuisine"}
              className="max-h-[78vh] w-auto rounded-xl object-contain"
            />
            {images[selectedIdx].alt && (
              <p className="text-gray-200 text-sm mt-3 text-center max-w-2xl">
                {images[selectedIdx].alt}
              </p>
            )}
          </div>

          <button
            type="button"
            aria-label="Next"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedIdx((selectedIdx + 1) % images.length);
            }}
            className="absolute right-4 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      )}
    </>
  );
}
