"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, Phone, MapPin } from "lucide-react";
import { site as defaultSite, type SiteConfig } from "@/lib/site";

export function SiteHeader({ siteConfig = defaultSite }: { siteConfig?: SiteConfig }) {
  const site = siteConfig;
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname?.startsWith(href.replace(/\/$/, ""));
  };

  const leftNav = site.nav.slice(0, 5);
  const rightNav = site.nav.slice(5);
  const garlandBulbs = Array.from({ length: 40 }, (_, i) => i);

  const linkCls = (active: boolean) =>
    `relative font-poppins text-[16px] font-medium whitespace-nowrap py-1.5 transition-colors after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[2px] after:bg-[#f99a08] after:transition-all after:duration-200 ${
      active
        ? "text-[#f99a08] after:w-full"
        : "text-white hover:text-[#f99a08] after:w-0 hover:after:w-full"
    }`;

  return (
    <header className="sticky top-0 z-50 bg-black/80 backdrop-blur-md text-white shadow-[0_8px_10px_0_rgba(249,154,8,0.55)]">
      <div className="max-w-[1200px] mx-auto px-5 h-[88px] flex items-center justify-between gap-4">
        {/* Left Navigation (40% desktop) */}
        <nav
          aria-label="Primary Left"
          className="hidden lg:flex items-center justify-end gap-7 flex-1 pr-4"
        >
          {leftNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={linkCls(Boolean(isActive(item.href)))}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Center Logo (130px wide on desktop matching Elementor header) */}
        <Link
          href="/"
          className="shrink-0 flex items-center justify-center"
          aria-label="Crown Indian Cuisine Home"
        >
          <Image
            src={site.logo}
            alt="Crown Indian Cuisine"
            width={130}
            height={83}
            priority
            sizes="130px"
            className="w-[104px] sm:w-[130px] h-auto object-contain py-1.5"
          />
        </Link>

        {/* Right Navigation + Order Online + Book A Table (40% desktop) */}
        <nav
          aria-label="Primary Right"
          className="hidden lg:flex items-center justify-start gap-5 flex-1 pl-4"
        >
          {rightNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={linkCls(Boolean(isActive(item.href)))}
            >
              {item.label}
            </Link>
          ))}
          <Link href="/book-a-table/" className={linkCls(Boolean(isActive("/book-a-table/")))}>
            Book A Table
          </Link>
          <a
            href={site.orderOnlineUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={linkCls(false)}
          >
            Order Online
          </a>
        </nav>

        {/* Mobile Actions */}
        <div className="flex lg:hidden items-center gap-2">
          <Link
            href="/book-a-table/"
            className="font-poppins border border-[#f99a08] text-white hover:bg-[#f99a08] hover:text-black font-semibold text-xs px-3 py-2 rounded-full transition-colors whitespace-nowrap"
          >
            Book Table
          </Link>
          <a
            href={site.orderOnlineUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-poppins bg-[#f99a08] hover:bg-[#e08900] text-black font-semibold text-xs px-3.5 py-2 rounded-full transition-colors whitespace-nowrap"
          >
            Order Online
          </a>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle Menu"
            className="p-2 rounded-lg text-white hover:text-[#f99a08] hover:bg-white/10 cursor-pointer"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#111111] border-t border-white/10 px-5 py-4 space-y-1.5">
          {site.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`block font-poppins px-3 py-2.5 rounded-lg text-[16px] font-medium ${
                isActive(item.href)
                  ? "bg-[#f99a08]/15 text-[#f99a08]"
                  : "text-white hover:bg-white/5 hover:text-[#f99a08]"
              }`}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/book-a-table/"
            onClick={() => setMobileOpen(false)}
            className={`block font-poppins px-3 py-2.5 rounded-lg text-[16px] font-medium ${
              isActive("/book-a-table/")
                ? "bg-[#f99a08]/15 text-[#f99a08]"
                : "text-white hover:bg-white/5 hover:text-[#f99a08]"
            }`}
          >
            Book A Table
          </Link>
          <a
            href={site.orderOnlineUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMobileOpen(false)}
            className="block font-poppins px-3 py-2.5 rounded-lg text-[16px] font-medium text-[#f99a08] hover:bg-white/5"
          >
            Order Online
          </a>
          <div className="pt-3 mt-2 border-t border-white/10 flex flex-col gap-2 text-xs text-gray-300 px-3">
            <a href={`tel:${site.phone}`} className="flex items-center gap-2 hover:text-[#f99a08]">
              <Phone className="w-3.5 h-3.5 text-[#f99a08]" /> {site.phoneDisplay}
            </a>
            <span className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#f99a08]" /> {site.address}
            </span>
          </div>
        </div>
      )}

      {/* Christmas Header Garland Lights */}
      <div className="premium-christmas-garland" aria-hidden="true">
        {garlandBulbs.map((i) => (
          <span
            key={i}
            className={`premium-christmas-bulb ${i % 2 === 1 ? "hidden md:block" : ""}`}
            style={{ left: `${1 + (i / (garlandBulbs.length - 1)) * 98}%` }}
          />
        ))}
      </div>
    </header>
  );
}
