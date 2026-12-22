"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

export function AdminPagination({
  page,
  totalItems,
  perPage,
  onPageChange,
  compact = false,
  dark = false,
}: {
  page: number;
  totalItems: number;
  perPage: number;
  onPageChange: (nextPage: number) => void;
  compact?: boolean;
  dark?: boolean;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const safePage = Math.min(Math.max(1, page), totalPages);
  if (totalItems <= perPage) return null;

  const start = (safePage - 1) * perPage + 1;
  const end = Math.min(totalItems, safePage * perPage);

  const btnCls = dark
    ? "inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 disabled:opacity-35 text-gray-200 px-2 py-1 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
    : "inline-flex items-center justify-center rounded-lg border border-gray-200 bg-white hover:border-[#f99a08] disabled:opacity-40 text-gray-700 px-2.5 py-1.5 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-100/80">
      {!compact && (
        <span className={`text-xs ${dark ? "text-gray-400" : "text-gray-500"}`}>
          {start}–{end} of {totalItems}
        </span>
      )}

      <div className="flex items-center gap-1.5 ml-auto">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Previous page"
          className={btnCls}
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          {!compact && <span className="ml-0.5">Prev</span>}
        </button>

        <span
          className={`text-xs font-semibold px-2 ${
            dark ? "text-gray-300" : "text-[#141b38]"
          }`}
        >
          {safePage} / {totalPages}
        </span>

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Next page"
          className={btnCls}
        >
          {!compact && <span className="mr-0.5">Next</span>}
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
