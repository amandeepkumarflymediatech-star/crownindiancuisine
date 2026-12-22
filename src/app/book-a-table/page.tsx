import type { Metadata } from "next";
import { getPageBySlug } from "@/lib/data";
import { fetchPageFromDb } from "@/lib/content.server";
import { buildMetadata } from "@/lib/seo";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { ContactSplitSection } from "@/components/ContactSplitSection";

const page = getPageBySlug("book-a-table")!;

export async function generateMetadata(): Promise<Metadata> {
  const p = (await fetchPageFromDb("book-a-table")) || page;
  return buildMetadata(p.seo, "/book-a-table/");
}

export default function BookATablePage() {
  return (
    <>
      <PageHeaderBanner
        title="Book A Table"
        subtitle="Reserve your table at Crown Indian Cuisine, 316 Crown St, Wollongong."
        breadcrumbLabel="Book A Table"
        bottomFill="cream"
      />

      <ContactSplitSection
        variant="booking"
        pageTitle="Book A Table"
        leftHeading="Visit Us"
        formHeading="Book A Table"
        showHours
        bgClass="bg-[#fffaf3]"
      />
    </>
  );
}
