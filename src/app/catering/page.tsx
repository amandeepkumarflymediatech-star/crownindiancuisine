import type { Metadata } from "next";
import { getPageBySlug } from "@/lib/data";
import { fetchPageFromDb } from "@/lib/content.server";
import { buildMetadata } from "@/lib/seo";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { ElementorDivider } from "@/components/ElementorDivider";
import { InquiryForm } from "@/components/InquiryForm";
import { FaqAccordion } from "@/components/FaqAccordion";

const staticPage = getPageBySlug("catering")!;

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const page = (await fetchPageFromDb("catering")) || staticPage;
  return buildMetadata(page.seo, "/catering/");
}

const CATERING_BULLETS = [
  "Experienced chefs cooking every meal to perfection",
  "Bursting with aromatics and familiar Indian spices",
  "Diet-friendly options – vegan, vegetarian, and gluten-free choices",
  "Affordable catering packages starting from $22 per person across Wollongong & the Illawarra",
  "Fresh preparation for each dish",
];

export default async function CateringPage() {
  const page = (await fetchPageFromDb("catering")) || staticPage;

  return (
    <>
      <PageHeaderBanner
        title="Catering"
        breadcrumbLabel="Catering"
        bottomFill="cream"
        titleFont="arizonia"
      />

      {/* Section 2 matching live f852168 on #FFFAF3 */}
      <section className="py-[60px] px-5 bg-[#fffaf3]">
        <div className="max-w-[1200px] mx-auto">
          <div className="text-center max-w-4xl mx-auto">
            <h2 className="font-playball text-[34px] md:text-[50px] font-medium text-black leading-[1.15]">
              Find the Perfect Indian Caterers For Your Event!
            </h2>
            <ElementorDivider align="center" variant="dark" />
          </div>

          <p className="font-poppins text-[16px] font-normal text-black leading-relaxed text-center max-w-5xl mx-auto mt-4 px-2 sm:px-10">
            Being able to find authentic explorations of Indian cuisine can be
            thoroughly difficult on foreign shores. This is especially true if you
            are trying to find a catering service for any of your events. However,
            with the help of Crown Indian Cuisine, a leading provider of Indian
            catering in Wollongong, you do not have to worry about anything! From
            delectable meal options to cohesive Indian flavours, you can easily
            ensure that you are able to find the perfect caterers for your event.
            Crown Indian Cuisine takes pride in not only offering delicious Indian
            meals but also becoming a safe haven for all our Indian diaspora residing
            in Australia, who are looking for familiar flavours of their home country.
            Let your guests relish the flavours of India by booking the best
            services of Indian catering today!
          </p>

          {/* White Outer Rounded-20px Container matching live 694d496 */}
          <div className="mt-10 bg-white rounded-[20px] px-5 py-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Content (Why Choose Crown Indian Cuisine?) */}
            <div className="lg:col-span-6 space-y-4">
              <div>
                <h2 className="font-playball text-[34px] md:text-[50px] font-medium text-black leading-[1.1]">
                  Why Choose Crown Indian Cuisine?
                </h2>
                <ElementorDivider align="left" variant="dark" />
              </div>

              <div className="font-poppins text-[16px] font-medium text-black leading-relaxed text-justify space-y-4">
                <p>
                  Crown Indian Cuisine aims to ensure that each of your guests can
                  taste the nostalgia of their mother&apos;s home-cooked meals. Our
                  dishes ensure a nutritious and enriching experience for all. We make
                  sure that your guests will leave satisfied.
                </p>
                <p className="font-bold text-black">
                  Crown Indian Cuisine ensures:
                </p>
                <ul className="list-disc pl-6 space-y-1.5 font-normal">
                  {CATERING_BULLETS.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Right White Soft-Shadow Form Card matching live 3fc8ad0 */}
            <div className="lg:col-span-6 bg-white rounded-[20px] shadow-[0_0_60px_0_rgba(0,0,0,0.13)] p-6 sm:p-8">
              <InquiryForm
                embedded
                surface="light"
                variant="catering"
                pageTitle="Catering Inquiry"
                heading="Request a Catering Quote"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 3 FAQ matching live 160d268 + 2c22597 (Arizonia orange title + black expanded answer) */}
      <FaqAccordion faqs={page.faqs} title="FAQ" variant="catering" />
    </>
  );
}
