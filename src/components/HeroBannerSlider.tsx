"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const SLIDES = [
  {
    src: "/media/wp-content/uploads/2026/10/crown-website-banner.jpg.jpeg",
    alt: "Traditional Indian food platter with rice, naan, and curries at Crown Indian Cuisine.",
  },
  {
    src: "/media/wp-content/uploads/2026/07/weekend-web.jpg-1.jpeg",
    alt: "Weekend Breakfast Special at Crown Indian Cuisine Wollongong.",
  },
];

export function HeroBannerSlider() {
  const [index, setIndex] = useState(0);
  const [mountExtra, setMountExtra] = useState(false);

  useEffect(() => {
    const bootTimer = setTimeout(() => setMountExtra(true), 2200);
    const id = setInterval(() => {
      setMountExtra(true);
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 5500);
    return () => {
      clearTimeout(bootTimer);
      clearInterval(id);
    };
  }, []);

  const prev = () => {
    setMountExtra(true);
    setIndex((i) => (i - 1 + SLIDES.length) % SLIDES.length);
  };
  const next = () => {
    setMountExtra(true);
    setIndex((i) => (i + 1) % SLIDES.length);
  };

  return (
    <section
      className="relative w-full overflow-hidden bg-black"
      aria-label="Featured Promotions"
    >
      <div className="relative w-full aspect-[16/9] sm:aspect-[2/1] max-h-[780px] bg-black">
        {SLIDES.map((slide, idx) => {
          if (idx > 0 && !mountExtra) return null;
          const isFirst = idx === 0;
          return (
            <Image
              key={slide.src}
              src={slide.src}
              alt={slide.alt}
              fill
              priority={isFirst}
              fetchPriority={isFirst ? "high" : "low"}
              loading={isFirst ? "eager" : "lazy"}
              sizes="100vw"
              className={`object-cover object-left transition-opacity duration-1000 ${
                idx === index ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
              }`}
            />
          );
        })}
      </div>

      {/* Subtle Slide Controls */}
      <button
        type="button"
        onClick={prev}
        aria-label="Previous banner"
        className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-[#f99a08] text-white hover:text-black flex items-center justify-center transition-colors cursor-pointer"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <button
        type="button"
        onClick={next}
        aria-label="Next banner"
        className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-[#f99a08] text-white hover:text-black flex items-center justify-center transition-colors cursor-pointer"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1">
        {SLIDES.map((slide, idx) => (
          <button
            key={slide.src}
            type="button"
            onClick={() => {
              setMountExtra(true);
              setIndex(idx);
            }}
            aria-label={`Show banner ${idx + 1}`}
            className="p-2 flex items-center justify-center cursor-pointer"
          >
            <span
              className={`block h-2 rounded-full transition-all ${
                idx === index ? "w-7 bg-[#f99a08]" : "w-2 bg-white/75 hover:bg-white"
              }`}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
