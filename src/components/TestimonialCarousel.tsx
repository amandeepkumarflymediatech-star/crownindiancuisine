"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface TestimonialItem {
  name: string;
  text: string;
  avatar: string;
}

export function TestimonialCarousel({
  items,
}: {
  items: TestimonialItem[];
}) {
  const [active, setActive] = useState(0);

  if (!items.length) return null;

  const current = items[active];
  const prev = () => setActive((i) => (i - 1 + items.length) % items.length);
  const next = () => setActive((i) => (i + 1) % items.length);

  return (
    <div className="relative max-w-4xl mx-auto">
      <div className="relative px-2 sm:px-12">
        {/* Prev/Next Controls */}
        <button
          type="button"
          onClick={prev}
          aria-label="Previous testimonial"
          className="hidden sm:flex absolute left-0 top-1/3 -translate-y-1/2 w-10 h-10 rounded-full bg-black hover:bg-[#f99a08] text-white hover:text-black items-center justify-center transition-colors shadow-md cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={next}
          aria-label="Next testimonial"
          className="hidden sm:flex absolute right-0 top-1/3 -translate-y-1/2 w-10 h-10 rounded-full bg-black hover:bg-[#f99a08] text-white hover:text-black items-center justify-center transition-colors shadow-md cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Speech Bubble matching Elementor #FFF8EF box */}
        <div className="relative bg-[#fff8ef] rounded-[10px] p-6 sm:p-8 shadow-sm">
          <p className="font-poppins text-base sm:text-[18px] leading-relaxed text-black text-center">
            {current.text}
          </p>
          <div
            aria-hidden="true"
            className="w-4 h-4 bg-[#fff8ef] rotate-45 mx-auto -mb-10 mt-6"
          />
        </div>

        {/* Centered Large Avatar matching live 141px circular photo */}
        <div className="mt-8 flex flex-col items-center gap-2">
          <Image
            src={current.avatar}
            alt={current.name}
            width={141}
            height={141}
            sizes="141px"
            className="w-28 h-28 sm:w-[141px] sm:h-[141px] rounded-full object-cover bg-white shadow-sm"
          />
          <p className="font-poppins text-base sm:text-[18px] font-semibold text-black">
            {current.name}
          </p>
        </div>
      </div>

      {/* Pagination Dots */}
      <div className="flex items-center justify-center gap-1 mt-4">
        {items.map((item, idx) => (
          <button
            key={item.name}
            type="button"
            onClick={() => setActive(idx)}
            aria-label={`View review by ${item.name}`}
            className="p-2 flex items-center justify-center cursor-pointer"
          >
            <span
              className={`block h-2.5 rounded-full transition-all ${
                idx === active ? "w-6 bg-[#a15000]" : "w-2.5 bg-gray-400 hover:bg-gray-500"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
