import type { Metadata } from "next";
import { getPageBySlug } from "@/lib/data";
import { fetchPageFromDb } from "@/lib/content.server";
import { buildMetadata } from "@/lib/seo";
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
        title="Offer"
        breadcrumbLabel="Offers"
        bottomFill="white"
        titleFont="arizonia"
      />

      <section className="py-[60px] px-5 bg-white">
        <div className="max-w-[1200px] mx-auto">
          <OffersCollage />
        </div>
      </section>
    </>
  );
}
