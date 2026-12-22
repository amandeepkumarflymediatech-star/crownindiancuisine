"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X, Sparkles } from "lucide-react";
import { site as defaultSite, type SiteConfig } from "@/lib/site";

export function PromoBannerModal({ siteConfig = defaultSite }: { siteConfig?: SiteConfig }) {
  const site = siteConfig;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const dismissed = sessionStorage.getItem("crown_promo_dismissed");
      if (!dismissed) {
        const timer = setTimeout(() => setOpen(true), 2500);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const close = () => {
    setOpen(false);
    try {
      sessionStorage.setItem("crown_promo_dismissed", "1");
    } catch {
      // ignore
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={site.promoPopup.title}
    >
      <div className="relative max-w-md w-full bg-[#111111] text-white border border-[#f99a08]/40 rounded-2xl p-6 shadow-2xl">
        <button
          type="button"
          onClick={close}
          aria-label="Close promotion"
          className="absolute top-3.5 right-3.5 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-gray-300"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 bg-[#f99a08]/15 text-[#f99a08] text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          Special Offer
        </div>

        <h3 className="text-2xl font-bold text-white mb-2">
          {site.promoPopup.title}
        </h3>
        <p className="text-[#f99a08] font-semibold text-base mb-4">
          {site.promoPopup.highlight}
        </p>

        <div className="space-y-1.5 text-xs text-gray-300 bg-white/5 rounded-xl p-3.5 mb-5">
          {site.promoPopup.timings.map((t, i) => (
            <p key={i}>{t}</p>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <Link
            href={site.promoPopup.ctaHref}
            onClick={close}
            className="flex-1 text-center bg-[#f99a08] hover:bg-[#e08900] text-black font-bold py-2.5 px-4 rounded-full text-sm transition-colors"
          >
            {site.promoPopup.ctaLabel}
          </Link>
          <a
            href={site.orderOnlineUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={close}
            className="flex-1 text-center border border-white/20 hover:border-[#f99a08] text-white font-semibold py-2.5 px-4 rounded-full text-sm transition-colors"
          >
            Order Online
          </a>
        </div>
      </div>
    </div>
  );
}
