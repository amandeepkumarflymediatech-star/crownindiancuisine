import type { Metadata } from "next";
import { getPageBySlug } from "@/lib/data";
import { fetchMenuFromDb, fetchPageFromDb } from "@/lib/content.server";
import { buildMetadata } from "@/lib/seo";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { MenuExplorer } from "@/components/MenuExplorer";
import { FaqAccordion } from "@/components/FaqAccordion";

const staticMenuPage = getPageBySlug("our-menu")!;

export async function generateMetadata(): Promise<Metadata> {
  const page = (await fetchPageFromDb("our-menu")) || staticMenuPage;
  return buildMetadata(page.seo, "/our-menu/");
}

export const revalidate = 60;

export default async function OurMenuPage() {
  const [menu, page] = await Promise.all([
    fetchMenuFromDb(),
    fetchPageFromDb("our-menu"),
  ]);
  const faqs = page?.faqs?.length ? page.faqs : menu.faqs;

  return (
    <>
      <PageHeaderBanner
        title="Our Menu"
        breadcrumbLabel="Our Menu"
        bottomFill="white"
        titleFont="arizonia"
      />
      <div className="bg-white py-10 px-5">
        <div className="max-w-[1200px] mx-auto">
          <MenuExplorer deals={menu.deals} categories={menu.categories} />
        </div>
      </div>
      <FaqAccordion faqs={faqs} title="FAQ" variant="live" />
    </>
  );
}
