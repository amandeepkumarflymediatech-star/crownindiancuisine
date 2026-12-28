import type { Metadata } from "next";
import Link from "next/link";
import { getPageBySlug } from "@/lib/data";
import { fetchPageFromDb } from "@/lib/content.server";
import { buildMetadata } from "@/lib/seo";
import { site } from "@/lib/site";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { OffersCollage } from "@/components/OffersCollage";

const page = getPageBySlug("offers")!;

export async function generateMetadata(): Promise<Metadata> {
  const p = (await fetchPageFromDb("offers")) || page;
  return buildMetadata(p.seo, "/offers/");
}

export default function OffersPage() {
  return (
    <>
      <PageHeaderBanner
        title="Offers & Deals"
        breadcrumbLabel="Offers"
        bottomFill="white"
        titleFont="arizonia"
      />

      <section className="py-[60px] px-5 bg-white font-poppins">
        <div className="max-w-[1200px] mx-auto space-y-8">
          <div className="rounded-[12px] bg-[#fffaf3] border border-amber-200 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-semibold text-black">
                Current Specials, Meal Boxes &amp; Weekend Feast
              </h2>
              <p className="text-sm text-[#2d2d2d] leading-relaxed max-w-3xl">
                Enjoy our Veg Meal Box ($15.99), Non-Veg Meal Box ($16.99), Veg &amp; Non-Veg Meal Deals ($26.99), Everyday Value Lunch Thalis (11:30 am – 3:00 pm), and Weekend Breakfast &amp; Special Menu. Offers are available for dine-in and takeaway unless marked otherwise and cannot be combined with other discounts.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/book-a-table/"
                className="bg-black hover:bg-[#a15000] text-white font-semibold text-sm px-6 py-2.5 rounded-[50px] transition-colors"
              >
                Book A Table
              </Link>
              <a
                href={site.orderOnlineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#f99a08] hover:bg-black text-black hover:text-white font-semibold text-sm px-6 py-2.5 rounded-[50px] transition-colors"
              >
                Order Online
              </a>
            </div>
          </div>

          <OffersCollage />
        </div>
      </section>
    </>
  );
}
