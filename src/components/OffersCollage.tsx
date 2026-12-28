"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";

const OFFER_IMAGES = [
  {
    src: "/media/wp-content/uploads/2026/10/weekend-menu.jpeg",
    alt: "Indian food special menu with naan, curry, and pizza at Crown Indian Cuisine.",
  },
  {
    src: "/media/wp-content/uploads/2024/09/crown-1.jpg",
    alt: "Savoury Veg Meal Box with curry, rice, naan, and butter masala or dal Makhani at Crown Indian Cuisine.",
  },
  {
    src: "/media/wp-content/uploads/2024/09/crowwn.jpg",
    alt: "Flavorful Indian curry paired with naan and rice, available at Crown Indian Cuisine in Wollongong.",
  },
  {
    src: "/media/wp-content/uploads/2024/02/d01.jpg",
    alt: "Rich Indian curry with rice, naan, and chicken or lamb, Non-Veg Meal Deal $26.99.",
  },
  {
    src: "/media/wp-content/uploads/2024/02/d02.jpg",
    alt: "Delicious Indian curry meal with rice, naan, and curry options from Crown Indian Cuisine.",
  },
];

export function OffersCollage() {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (selectedIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedIdx(null);
      if (e.key === "ArrowRight")
        setSelectedIdx((i) => (i === null ? null : (i + 1) % OFFER_IMAGES.length));
      if (e.key === "ArrowLeft")
        setSelectedIdx((i) =>
          i === null ? null : (i - 1 + OFFER_IMAGES.length) % OFFER_IMAGES.length
        );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedIdx]);

  const renderTile = (idx: number) => (
    <button
      type="button"
      onClick={() => setSelectedIdx(idx)}
      className="block w-full overflow-hidden cursor-pointer focus:outline-none group"
    >
      <Image
        src={OFFER_IMAGES[idx].src}
        alt={OFFER_IMAGES[idx].alt}
        width={idx === 0 ? 1280 : 1000}
        height={idx === 0 ? 1600 : 1000}
        sizes="(max-width: 768px) 94vw, 560px"
        className="w-full h-auto block object-contain group-hover:scale-[1.01] transition-transform duration-300"
      />
    </button>
  );

  return (
    <>
      <div className="space-y-6">
        {/* Row 1 (Elementor 788a475: weekend-menu + crown-1 side by side) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div>{renderTile(0)}</div>
          <div>{renderTile(1)}</div>
        </div>

        {/* Row 2 (Elementor 77333db: left stacked crowwn + d01, right tall d02) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div className="space-y-6">
            {renderTile(2)}
            {renderTile(3)}
          </div>
          <div>{renderTile(4)}</div>
        </div>
      </div>

      {/* Lightbox */}
      {selectedIdx !== null && OFFER_IMAGES[selectedIdx] && (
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
              setSelectedIdx(
                (selectedIdx - 1 + OFFER_IMAGES.length) % OFFER_IMAGES.length
              );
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
              src={OFFER_IMAGES[selectedIdx].src}
              alt={OFFER_IMAGES[selectedIdx].alt}
              className="max-h-[82vh] w-auto rounded-lg object-contain"
            />
          </div>

          <button
            type="button"
            aria-label="Next"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedIdx((selectedIdx + 1) % OFFER_IMAGES.length);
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
