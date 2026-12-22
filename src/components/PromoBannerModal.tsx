"use client";

import { useEffect, useState } from "react";
import { site as defaultSite, type SiteConfig } from "@/lib/site";

export function PromoBannerModal({ siteConfig = defaultSite }: { siteConfig?: SiteConfig }) {
  const site = siteConfig;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const dismissed = sessionStorage.getItem("crown_promo_dismissed");
      if (!dismissed) {
        const timer = setTimeout(() => setOpen(true), 1200);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => {
    setOpen(false);
    try {
      sessionStorage.setItem("crown_promo_dismissed", "1");
    } catch {
      // ignore
    }
  };

  if (!open) return null;

  const headline =
    site.promoPopup?.highlight ||
    site.promoPopup?.title ||
    "Doing Bottomless Brunch & Dinner for $65 pp with endless beers and in-house wine!";

  return (
    <div
      className="fixed inset-0 z-[9999999] flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={headline}
      onClick={close}
    >
      <div
        className="relative max-w-[740px] w-full bg-[#fff8ee] text-[#2d2d2d] rounded-[5px] p-6 sm:p-7 shadow-[0_10px_25px_4px_rgba(2,2,2,0.5)] text-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top-Right Solid Black Circular Close Button matching live pum-1226 */}
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute top-2 right-2 w-[28px] h-[28px] rounded-full bg-black hover:bg-[#f99a08] text-white hover:text-black flex items-center justify-center font-serif text-[20px] leading-none transition-colors cursor-pointer"
        >
          ×
        </button>

        {/* Centered Playball Headline matching live WordPress Popup */}
        <h2 className="font-playball text-[28px] sm:text-[36px] font-normal text-black leading-[1.2] mb-5 pr-6 pl-2">
          {headline}
        </h2>

        {/* Timings & Menu Copy in clean Poppins */}
        <div className="font-poppins text-[14px] sm:text-[15px] font-light text-[#2d2d2d] space-y-4 leading-relaxed">
          <div>
            <p className="mb-2">Monday To Friday:</p>
            <p>
              Lunch 11:30 am &ndash; 3:00 pm
              <br />
              Dinner 4:30 pm &ndash; 9:30 pm
            </p>
          </div>

          <div>
            <p className="mb-2">Saturday &amp; Sunday</p>
            <p>
              Breakfast &amp; Lunch 9:00 am &ndash; 3:00 pm
              <br />
              Dinner 4:30 pm &ndash; 9:30 pm
            </p>
          </div>

          <p>
            Try our Punjabi Samosa &amp; Chicken Tikka.
            <br />
            For mains, Enjoy our Curry Platter (2 veg + 2 non-veg) with papadums,
            rice, and naan.
            <br />
            Don&rsquo;t miss Gulab Jamun for dessert.
          </p>

          <p className="text-black text-[15px] sm:text-[16px] font-semibold">
            Note: A 1.6% surcharge applies to card payments
          </p>
        </div>
      </div>
    </div>
  );
}
