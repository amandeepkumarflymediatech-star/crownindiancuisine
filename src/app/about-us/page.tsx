import type { Metadata } from "next";
import Link from "next/link";
import { getPageBySlug, site } from "@/lib/data";
import { fetchPageFromDb } from "@/lib/content.server";
import { buildMetadata } from "@/lib/seo";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { ElementorDivider } from "@/components/ElementorDivider";
import { FaqAccordion } from "@/components/FaqAccordion";

const staticPage = getPageBySlug("about-us")!;

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const page = (await fetchPageFromDb("about-us")) || staticPage;
  return buildMetadata(page.seo, "/about-us/");
}

export default async function AboutUsPage() {
  const page = (await fetchPageFromDb("about-us")) || staticPage;

  return (
    <>
      <PageHeaderBanner
        title="About Us"
        breadcrumbLabel="About Us"
        bottomFill="cream"
      />

      {/* Section 2 matching live b1c281b */}
      <section className="py-[60px] px-5 bg-[#fffaf3]">
        <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <img
              src="/media/wp-content/uploads/2023/11/abt01.png"
              alt="Crown Indian Cuisine Wollongong"
              className="w-full h-auto object-cover"
            />
          </div>

          <div className="lg:col-span-7 bg-white shadow-[0_0_10px_0_rgba(0,0,0,0.22)] p-6 sm:p-8 space-y-4">
            <div>
              <h2 className="font-playball text-[34px] md:text-[50px] font-medium text-black leading-none">
                About Us
              </h2>
              <ElementorDivider align="left" variant="dark" />
            </div>

            <div className="font-poppins text-[16px] font-medium text-black leading-relaxed text-justify space-y-4">
              <p>
                Crown Indian Restaurant is a dedicated restaurant in the heart of
                Wollongong offering consistent taste and authenticity across classic
                north &amp; street-style Indian cuisine — from crisp Punjabi Samosa and
                Seekh Kebab to rich slow-simmered curries, Malai Kofta, thalis, and
                tandoor-baked naan.
              </p>
              <p>
                We prioritise balanced spices, quality ingredients, and warm hospitality
                for dine-in, takeaway, weekend breakfast specials, and custom event
                catering.
              </p>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/our-menu/"
                className="inline-block font-poppins text-[16px] font-medium bg-black hover:bg-[#f99a08] text-white hover:text-black rounded-[50px] px-7 py-3 transition-colors"
              >
                Our Menu
              </Link>
              <a
                href={site.orderOnlineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block font-poppins text-[16px] font-medium bg-[#f99a08] hover:bg-black text-black hover:text-white rounded-[50px] px-7 py-3 transition-colors"
              >
                Order Online
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Story Section matching live 6e78fb0 */}
      <section className="py-[50px] px-5 bg-white">
        <div className="max-w-[1200px] mx-auto">
          <div className="bg-white rounded-[10px] shadow-[0_0_10px_0_rgba(0,0,0,0.1)] p-6 sm:p-10">
            <div
              className="wp-prose font-poppins"
              dangerouslySetInnerHTML={{ __html: page.html }}
            />
          </div>
        </div>
      </section>

      <FaqAccordion faqs={page.faqs} title="FAQ" variant="live" />
    </>
  );
}
