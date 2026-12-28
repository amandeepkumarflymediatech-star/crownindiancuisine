import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, Clock, Tag, Folder, ArrowLeft } from "lucide-react";
import {
  formatDateAU,
  getAllRootSlugs,
  site,
} from "@/lib/data";
import {
  fetchPageFromDb,
  fetchPostBySlugFromDb,
  fetchPostsIndexFromDb,
} from "@/lib/content.server";
import { buildMetadata } from "@/lib/seo";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { ElementorDivider } from "@/components/ElementorDivider";
import { ContactSplitSection } from "@/components/ContactSplitSection";
import { BlogContactSidebar } from "@/components/BlogContactSidebar";
import { InquiryForm } from "@/components/InquiryForm";
import { FaqAccordion } from "@/components/FaqAccordion";
import { BlogViewCounter } from "@/components/BlogViewCounter";

export const dynamicParams = true;
export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  return getAllRootSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = await fetchPageFromDb(slug);
  if (page) {
    return buildMetadata(page.seo, page.route);
  }
  const post = await fetchPostBySlugFromDb(slug);
  if (post) {
    return buildMetadata(post.seo, post.route);
  }
  return {};
}

const WEEKEND_BREAKFAST_ITEMS = [
  { name: "Chole Bhature", price: "$10" },
  { name: "Sarso Ka Saag Makki Ki Roti", price: "$10" },
  { name: "Aloo Paratha", price: "$10" },
  { name: "Bread Pakoda", price: "$10" },
  { name: "Veg Sandwich", price: "$10" },
  { name: "Samosa Chaat", price: "$10" },
  { name: "Aloo Puri", price: "$10" },
  { name: "Chai", price: "$4" },
  { name: "Lassi", price: "$7" },
  { name: "Extra Roti", price: "$4" },
];

const DIWALI_BUFFET_COURSES = [
  {
    title: "Pani Puri | Papadi Chaat | Aloo Tikki Chaat",
    subtitle: "Street Chaat Counter",
  },
  {
    title: "Bread Pakora | Veg Noodles",
    subtitle: "Hot Festive Snacks",
  },
  {
    title: "Dal Makhani | Butter Chicken",
    subtitle: "Signature Curries",
  },
  {
    title: "Rice | Naans | Raita | Salad | Gulab Jamun",
    subtitle: "Accompaniments & Dessert",
  },
];

const MOTHERS_DAY_COURSES = [
  {
    group: "Entrees",
    items: [
      "Hare Masale Ka Bhuna Paneer",
      "Murgh Angar Bedgi",
      "Gilafi Seekh Kebab",
    ],
  },
  {
    group: "Main Course (Select any three)",
    items: [
      "Shaam Savera",
      "Dhaba Dal Fry",
      "Cream Chicken",
      "Lamb Do Pyaza",
      "Boiled Rice / Butter Naan / Garlic Naan",
    ],
  },
  {
    group: "Dessert",
    items: ["Keshar Phirni"],
  },
];

export default async function RootSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // 1. WordPress Page
  const page = await fetchPageFromDb(slug);
  if (page) {
    // Special Page 1: Weekend Breakfast Special
    if (slug === "weekend-special") {
      return (
        <>
          <PageHeaderBanner
            title="Weekend Special"
            breadcrumbLabel="Weekend Special"
            bottomFill="cream"
          />

          <section className="py-[50px] px-5 bg-[#fffaf3]">
            <div className="max-w-[900px] mx-auto bg-white border-4 border-[#f0a322] p-6 sm:p-10 shadow-[0_0_15px_rgba(0,0,0,0.12)] font-poppins relative overflow-hidden">
              <div className="text-center">
                <p className="text-5xl font-bold text-[#e69b12] tracking-wider leading-none">
                  CROWN
                </p>
                <p className="text-2xl font-medium text-[#c78a18] uppercase tracking-widest mt-1">
                  Indian Cuisine
                </p>
              </div>

              <div className="mt-7 mb-5 bg-[#f0a322] text-white text-center text-xl sm:text-2xl font-semibold uppercase py-3 px-4 rounded-full">
                Weekend Breakfast Special
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 border-2 border-gray-500 mb-6 text-center font-semibold text-gray-800">
                <div className="py-3 px-4 border-b sm:border-b-0 sm:border-r-2 border-gray-500">
                  Weekend
                </div>
                <div className="py-3 px-4 border-b sm:border-b-0 sm:border-r-2 border-gray-500">
                  Breakfast
                </div>
                <div className="py-3 px-4">9AM – 3PM</div>
              </div>

              <table className="w-full border-collapse">
                <tbody>
                  {WEEKEND_BREAKFAST_ITEMS.map((item) => (
                    <tr
                      key={item.name}
                      className="border-b border-dashed border-gray-300"
                    >
                      <td className="py-3 px-2 text-lg sm:text-[22px] text-black">
                        {item.name}
                      </td>
                      <td className="py-3 px-2 text-right text-lg sm:text-[22px] font-bold text-black">
                        {item.price}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <p className="mt-8 text-center text-2xl sm:text-3xl font-bold text-black uppercase tracking-wide">
                Dine-In or Takeaway
              </p>

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <a
                  href={site.orderOnlineUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-black hover:bg-[#f99a08] text-white hover:text-black font-semibold text-sm px-7 py-3 rounded-[50px] transition-colors"
                >
                  Order Online
                </a>
                <Link
                  href="/book-a-table/"
                  className="bg-[#f99a08] hover:bg-black text-black hover:text-white font-semibold text-sm px-7 py-3 rounded-[50px] transition-colors"
                >
                  Book A Table
                </Link>
              </div>
            </div>
          </section>

          {page.faqs.length > 0 && (
            <FaqAccordion faqs={page.faqs} title="FAQ" variant="live" />
          )}
        </>
      );
    }

    // Special Page 2: Diwali Buffet
    if (slug === "diwali-buffet") {
      return (
        <>
          <PageHeaderBanner
            title="Diwali Buffet"
            breadcrumbLabel="Diwali Buffet"
            bottomFill="cream"
          />

          <section className="py-[55px] px-5 bg-[#fffaf3]">
            <div className="max-w-[1200px] mx-auto text-center">
              <h2 className="font-playball text-[34px] md:text-[50px] font-medium text-black leading-tight">
                Indulge in Festive Favorites
              </h2>
              <p className="font-poppins text-2xl sm:text-3xl font-bold text-[#a15000] mt-2">
                From $22!
              </p>
              <ElementorDivider align="center" variant="dark" />

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">
                {DIWALI_BUFFET_COURSES.map((course) => (
                  <div
                    key={course.title}
                    className="bg-white rounded-[10px] shadow-[0_0_10px_0_rgba(249,154,8,0.45)] p-6 text-center font-poppins border border-amber-200/70"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-[#a15000] mb-2">
                      {course.subtitle}
                    </p>
                    <h3 className="text-lg font-semibold text-black leading-snug">
                      {course.title}
                    </h3>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <ContactSplitSection
            variant="event"
            pageTitle={page.wpTitle}
            leftHeading="Contact Us"
            formHeading="Enter Your Details"
            showHours
            bgClass="bg-white"
          />

          {page.faqs.length > 0 && (
            <FaqAccordion faqs={page.faqs} title="FAQ" variant="live" />
          )}
        </>
      );
    }

    // Special Page 3: Father's Day Special
    if (slug === "fathers-day-special") {
      return (
        <>
          <PageHeaderBanner
            title="Father's Day Special"
            subtitle="Seasonal family feast & specialty platter at Crown Indian Cuisine, Wollongong."
            breadcrumbLabel="Father's Day Special"
            bottomFill="cream"
          />

          <section className="bg-[#fffaf3] pt-8 px-5">
            <div className="max-w-[1200px] mx-auto space-y-6">
              <div className="bg-white border border-amber-200 rounded-[12px] p-5 text-center font-poppins">
                <p className="text-sm sm:text-base text-[#2d2d2d]">
                  <strong className="text-[#a15000]">Seasonal Event Menu:</strong> Celebrated annually on Father&apos;s Day. Reserve your table in advance or call{" "}
                  <a href={`tel:${site.phone}`} className="font-semibold text-[#a15000] hover:underline">
                    {site.phoneDisplay}
                  </a>{" "}
                  for group bookings and upcoming seasonal dates.
                </p>
              </div>
              <div className="w-full bg-black rounded-[12px] overflow-hidden shadow-md">
                <img
                  src="/media/wp-content/uploads/2025/09/crown-mobile-web.png"
                  alt="Father's Day Special at Crown Indian Cuisine"
                  className="w-full max-h-[680px] object-cover mx-auto"
                />
              </div>
            </div>
          </section>

          <ContactSplitSection
            variant="event"
            pageTitle={page.wpTitle}
            leftHeading="Contact Us"
            formHeading="Enter Your Details"
            showHours
            bgClass="bg-[#fffaf3]"
          />

          {page.faqs.length > 0 && (
            <FaqAccordion faqs={page.faqs} title="FAQ" variant="live" />
          )}
        </>
      );
    }

    // Special Page 4: Mother's Day
    if (slug === "mothers-day") {
      return (
        <>
          <section className="relative bg-black text-white py-14 px-5 overflow-hidden">
            <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 space-y-4">
                <h1 className="font-playball text-[36px] md:text-[50px] font-medium text-[#f99a08] leading-tight">
                  Celebrate Mother&apos;s Day With Crown Indian Cuisine
                </h1>
                <p className="font-poppins text-base text-gray-200 leading-relaxed">
                  Treat your mother with a delicious and memorable dining experience.
                  Indulge in authentic Indian flavours crafted with care and create
                  lasting memories together.
                </p>
              </div>
              <div className="lg:col-span-6">
                <img
                  src="/media/wp-content/uploads/2024/04/bannerimg.png"
                  alt="Celebrate Mother's Day at Crown Indian Cuisine"
                  className="w-full rounded-[10px] shadow-2xl object-cover"
                />
              </div>
            </div>
          </section>

          <section className="py-[60px] px-5 bg-[#fffaf3]">
            <div className="max-w-[1200px] mx-auto">
              <div className="text-center mb-8">
                <h2 className="font-playball text-[34px] md:text-[50px] font-medium text-black leading-tight">
                  Mother&apos;s Day Special Menu
                </h2>
                <ElementorDivider align="center" variant="dark" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {MOTHERS_DAY_COURSES.map((course) => (
                  <div
                    key={course.group}
                    className="bg-white rounded-[10px] shadow-[0_0_10px_0_rgba(249,154,8,0.45)] p-6 font-poppins"
                  >
                    <h3 className="font-playball text-[30px] text-[#a15000] mb-3">
                      {course.group}
                    </h3>
                    <ul className="space-y-2 text-sm text-black">
                      {course.items.map((dish) => (
                        <li
                          key={dish}
                          className="pb-2 border-b border-dashed border-gray-200 last:border-none"
                        >
                          {dish}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <ContactSplitSection
            variant="event"
            pageTitle={page.wpTitle}
            leftHeading="Contact Us"
            formHeading="Enter Your Details"
            showHours
            bgClass="bg-white"
          />
        </>
      );
    }

    // Special Page 5: Karva Chauth Booking
    if (slug === "karva-chauth-book-a-table") {
      return (
        <>
          <PageHeaderBanner
            title="Karva Chauth Special"
            breadcrumbLabel="Karva Chauth Special"
            bottomFill="cream"
          />

          <ContactSplitSection
            variant="booking"
            pageTitle={page.wpTitle}
            leftHeading="Contact Us"
            formHeading="Karva Chauth Special"
            showHours
            bgClass="bg-[#fffaf3]"
          />

          {page.faqs.length > 0 && (
            <FaqAccordion faqs={page.faqs} title="FAQ" variant="live" />
          )}
        </>
      );
    }

    // Default & Suburb SEO Pages (/indian-restaurant-in-*, etc.) matching live b1c281b + 6e78fb0
    const isBookingPage = slug.includes("book-a-table");
    const isSuburbPage = slug.startsWith("indian-restaurant-in-");
    const firstImg =
      page.sections?.[1]?.images?.[0]?.nextPublicPath ||
      (isSuburbPage
        ? "/media/wp-content/uploads/2025/02/2068.jpg"
        : "/media/wp-content/uploads/2023/11/abt01.png");

    return (
      <>
        <PageHeaderBanner
          title={page.wpTitle}
          subtitle={page.seo.description || undefined}
          breadcrumbLabel={page.wpTitle}
          bottomFill="cream"
        />

        {/* Intro Showcase matching live b1c281b */}
        <section className="py-[55px] px-5 bg-[#fffaf3]">
          <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5">
              <img
                src={firstImg}
                alt={page.wpTitle}
                className="w-full h-auto rounded-[10px] shadow-[0_0_10px_0_rgba(0,0,0,0.14)] object-cover"
              />
            </div>

            <div className="lg:col-span-7 bg-white shadow-[0_0_10px_0_rgba(0,0,0,0.22)] p-6 sm:p-8 space-y-4">
              <div>
                <h2 className="font-playball text-[34px] md:text-[48px] font-medium text-black leading-tight">
                  {page.wpTitle}
                </h2>
                <ElementorDivider align="left" variant="dark" />
              </div>

              {page.seo.description && (
                <p className="font-poppins text-[16px] font-medium text-black leading-relaxed text-justify">
                  {page.seo.description}
                </p>
              )}

              {isSuburbPage && (
                <p className="font-poppins text-[14px] text-[#2d2d2d] bg-[#fffaf3] border border-amber-200 rounded-[8px] px-4 py-3 leading-relaxed">
                  Visit us at <strong>316 Crown St, Wollongong NSW 2500</strong> — a short drive from {page.wpTitle.replace(/^Indian (?:Food|Restaurant) in /i, "")} with nearby street parking, dine-in tables, and fast online takeaway ordering.
                </p>
              )}

              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  href="/our-menu/"
                  className="inline-block font-poppins text-[15px] font-medium bg-black hover:bg-[#f99a08] text-white hover:text-black rounded-[50px] px-7 py-3 transition-colors"
                >
                  Our Menu
                </Link>
                <Link
                  href="/book-a-table/"
                  className="inline-block font-poppins text-[15px] font-medium bg-[#f99a08] hover:bg-black text-black hover:text-white rounded-[50px] px-7 py-3 transition-colors"
                >
                  Book A Table
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Full Content Section matching live 6e78fb0 */}
        <section className="py-[55px] px-5 bg-white">
          <div className="max-w-[1200px] mx-auto">
            <div
              className={
                page.forms.length > 0
                  ? "grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
                  : "bg-white rounded-[10px] shadow-[0_0_10px_0_rgba(0,0,0,0.1)] p-6 sm:p-10"
              }
            >
              <div
                className={`${
                  page.forms.length > 0
                    ? "lg:col-span-7 bg-white rounded-[10px] shadow-[0_0_10px_0_rgba(0,0,0,0.1)] p-6 sm:p-8"
                    : ""
                } wp-prose font-poppins`}
                dangerouslySetInnerHTML={{ __html: page.html }}
              />

              {page.forms.length > 0 && (
                <div className="lg:col-span-5 lg:sticky lg:top-28 bg-black rounded-[10px] shadow-[0_0_10px_0_rgba(0,0,0,0.2)] p-6 sm:p-8 text-white">
                  <div className="mb-5">
                    <h2 className="font-playball text-[34px] md:text-[42px] font-medium text-white leading-none">
                      {isBookingPage ? "Reserve Now" : "Enter Your Details"}
                    </h2>
                    <ElementorDivider align="left" variant="light" />
                  </div>
                  <InquiryForm
                    dark
                    embedded
                    variant={isBookingPage ? "event" : "contact"}
                    pageTitle={page.wpTitle}
                    heading={isBookingPage ? "Reserve / Enquire Now" : "Enter Your Details"}
                  />
                </div>
              )}
            </div>
          </div>
        </section>

        {page.faqs.length > 0 && (
          <FaqAccordion faqs={page.faqs} title="FAQ" variant="live" />
        )}
      </>
    );
  }

  // 2. Check WordPress Blog Post
  const post = await fetchPostBySlugFromDb(slug);
  if (!post) notFound();

  const postsIndex = await fetchPostsIndexFromDb();

  const related = postsIndex
    .filter(
      (p) =>
        p.slug !== post.slug &&
        p.categories.some((c) => post.categories.some((pc) => pc.id === c.id))
    )
    .slice(0, 3);

  return (
    <>
      {/* Live Single Post Banner (.elementor-438 05427b7) */}
      <PageHeaderBanner
        title={post.title}
        breadcrumbLabel="Blog"
        bottomFill="white"
        titleFont="arizonia"
      />

      <article className="bg-white py-[60px] px-5 font-poppins">
        <div className="max-w-[1200px] mx-auto">
          <div className="mb-6">
            <Link
              href="/blog/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#a15000] hover:underline"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Blog
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Sidebar (33.3% Orange Contact Card matching live elementor-438 1946585) */}
            <div className="lg:col-span-4 order-2 lg:order-1">
              <BlogContactSidebar pageTitle={`Blog: ${post.title}`} showActions />
            </div>

            {/* Right Article Column (66.7% matching live elementor-438 4ecf949) */}
            <div className="lg:col-span-8 order-1 lg:order-2 space-y-6">
              {/* Blog Featured Image */}
              <div className="overflow-hidden rounded-[10px] shadow-[0_0_10px_0_rgba(0,0,0,0.14)] bg-gray-100">
                <img
                  src={post.featuredImage || "/media/wp-content/uploads/2023/11/logonrew-1.png"}
                  alt={post.featuredAlt || post.title}
                  className="w-full h-auto max-h-[540px] object-cover"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 border-b border-gray-100 pb-4">
                <BlogViewCounter
                  slug={post.slug}
                  initialViews={post.viewCount || 0}
                />
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#f99a08]" />
                  {formatDateAU(post.date)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#f99a08]" />
                  {post.readingMinutes} min read
                </span>
                {post.categories.map((c) => (
                  <Link
                    key={c.id}
                    href={`/category/${c.slug}/`}
                    className="inline-flex items-center gap-1 bg-amber-50 text-[#a15000] border border-amber-200 px-2.5 py-0.5 rounded-full font-semibold hover:bg-amber-100"
                  >
                    <Folder className="w-3 h-3" />
                    {c.name}
                  </Link>
                ))}
              </div>

              <div
                className="wp-prose text-[16px] text-black text-justify leading-relaxed"
                dangerouslySetInnerHTML={{ __html: post.articleHtml }}
              />

              {post.faqs && post.faqs.length > 0 && (
                <div className="pt-4">
                  <FaqAccordion
                    faqs={post.faqs}
                    title="Frequently Asked Questions"
                    variant="live"
                  />
                </div>
              )}

              {post.tags.length > 0 && (
                <div className="pt-6 border-t border-gray-200 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-gray-500 mr-1">
                    <Tag className="w-3.5 h-3.5 text-[#f99a08]" /> Tags:
                  </span>
                  {post.tags.map((t) => (
                    <Link
                      key={t.id}
                      href={`/tag/${t.slug}/`}
                      className="text-xs bg-gray-100 hover:bg-[#f99a08] hover:text-black text-gray-700 px-3 py-1 rounded-full transition-colors"
                    >
                      #{t.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Related Posts */}
          {related.length > 0 && (
            <section className="mt-16 pt-10 border-t border-gray-200">
              <h2 className="font-playball text-4xl text-black mb-6">Related Articles</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {related.map((rp) => (
                  <article
                    key={rp.id}
                    className="bg-white rounded-[10px] overflow-hidden shadow-[0_0_10px_0_rgba(0,0,0,0.22)] hover:shadow-[0_0_14px_0_rgba(249,154,8,0.4)] transition-all"
                  >
                    <Link href={rp.route} className="block aspect-[20/11] bg-gray-100 overflow-hidden">
                      <img
                        src={rp.featuredImage || "/media/wp-content/uploads/2023/11/logonrew-1.png"}
                        alt={rp.featuredAlt || rp.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </Link>
                    <div className="p-4">
                      <p className="text-xs text-gray-500 mb-1">{formatDateAU(rp.date)}</p>
                      <h3 className="font-semibold text-base text-black leading-snug">
                        <Link href={rp.route} className="hover:text-[#f99a08]">
                          {rp.title}
                        </Link>
                      </h3>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      </article>
    </>
  );
}
