import type { Metadata } from "next";
import { getPageBySlug, site } from "@/lib/data";
import { fetchPageFromDb } from "@/lib/content.server";
import { buildMetadata } from "@/lib/seo";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { ContactSplitSection } from "@/components/ContactSplitSection";

const page = getPageBySlug("contact-us")!;

export async function generateMetadata(): Promise<Metadata> {
  const p = (await fetchPageFromDb("contact-us")) || page;
  return buildMetadata(p.seo, "/contact-us/");
}

export default function ContactUsPage() {
  return (
    <>
      <PageHeaderBanner
        title="Contact Us"
        breadcrumbLabel="Contact Us"
        bottomFill="cream"
        titleFont="arizonia"
      />

      <ContactSplitSection
        variant="contact"
        pageTitle="Contact Us"
        leftHeading="Contact Us"
        formHeading="Enter Your Details"
        headingFont="arizonia"
        formSurface="orange"
        bgClass="bg-[#fffaf3]"
      />

      {/* Full-Width Map matching live ef03605 */}
      <section className="w-full bg-white">
        <iframe
          title="Crown Indian Cuisine Wollongong Map"
          src={site.googleMapsEmbedUrl}
          className="w-full h-[450px] border-0 block"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </section>
    </>
  );
}
