import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getPageBySlug } from "@/lib/data";
import { fetchPageFromDb } from "@/lib/content.server";
import { buildMetadata } from "@/lib/seo";
import { HeroBannerSlider } from "@/components/HeroBannerSlider";
import { ElementorDivider } from "@/components/ElementorDivider";
import { FaqAccordion } from "@/components/FaqAccordion";
import { TestimonialCarousel } from "@/components/TestimonialCarousel";
import { ContactSplitSection } from "@/components/ContactSplitSection";

const fallbackHomePage = getPageBySlug("home")!;

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const page = (await fetchPageFromDb("home")) || fallbackHomePage;
  return buildMetadata(page.seo, "/");
}

const signatureDishes = [
  {
    name: "Punjabi Samosa (V)",
    price: "$10.90",
    description:
      "A short pocket pastry filled with vegetables and spices, served with mint sauce.",
    image: "/media/wp-content/uploads/2024/02/samosa-1.jpg",
    alt: "Fried Indian samosas with green chili and mint leaves on a red plate.",
  },
  {
    name: "VEG THALI",
    price: "$20.90",
    description:
      "3 Veg curry + Salad + Plain naan / Garlic naan + Rice (Availability 11:30 am to 3 pm)",
    image: "/media/wp-content/uploads/2024/04/vegthali.jpg",
    alt: "Delicious Indian thali platter with assorted curries, rice, naan, and fresh vegetables.",
  },
  {
    name: "Non Veg Thali",
    price: "$21.90",
    description:
      "2 Non-Veg curry + 1 Veg curry + Salad + Plain naan / Garlic naan + Rice (Availability 11:30 am to 3 pm)",
    image: "/media/wp-content/uploads/2024/02/nbonbf.jpg",
    alt: "Flavorful Non-Veg Indian Thali with curries, rice, naan, and salad at Crown Indian Cuisine.",
  },
  {
    name: "Gadbad Bhajiya (V, GF)",
    price: "$15.90",
    description:
      "Onion, potato, cauliflower, zucchini and spinach fritters. (V, GF)",
    image: "/media/wp-content/uploads/2024/02/Onion-Fritters-1.jpg",
    alt: "Crispy Indian vegetable fritters served with spicy sauce.",
  },
];

const whyChooseUs = [
  {
    title: "Excellent Quality",
    description: "We promise high food quality",
    icon: "/media/wp-content/uploads/2023/11/icon02.png",
  },
  {
    title: "Expert Chefs",
    description: "Expert chefs for perfect meals.",
    icon: "/media/wp-content/uploads/2023/11/icon03.png",
  },
  {
    title: "Diverse Menu",
    description: "Choose from a range of indian delicacies",
    icon: "/media/wp-content/uploads/2023/11/icon04.png",
  },
  {
    title: "Finest Service",
    description: "Reliable and timely food service",
    icon: "/media/wp-content/uploads/2023/11/icon01.png",
  },
];

const testimonials = [
  {
    name: "Tom Martin",
    text: "The takeaway service of Crown Indian Cuisine is better than any other restaurant. The food here is incredible, and they offer unmatched authentic taste. Friendly and hospitable staff to make your day with good food and warm hospitality.",
    avatar: "/media/wp-content/uploads/2023/11/user_21026473.png",
  },
  {
    name: "Harpreet Singh",
    text: "Crown Indian Cuisine stands at its peak; when it comes to offering delicious Indian food, I can't get enough of their food. It is truly a hospitable place; I visit here every week with my friends.",
    avatar: "/media/wp-content/uploads/2023/11/user_21026473.png",
  },
  {
    name: "Sejal Kaur",
    text: "Food at Crown Indian Cuisine has won my heart. There is just one word you can say after every bite: 'Wow'. Highly recommended place if anyone has a craving for Indian food.",
    avatar: "/media/wp-content/uploads/2023/11/user_21026473.png",
  },
];

export default async function HomePage() {
  const homePage = (await fetchPageFromDb("home")) || fallbackHomePage;

  return (
    <>
      {/* 1. Full-Width Hero Slideshow Banner */}
      <HeroBannerSlider />

      {/* 2. Best Indian Restaurant / Signature Dishes (#FFFAF3) */}
      <section className="py-[60px] px-5 bg-[#fffaf3]">
        <div className="max-w-[1200px] mx-auto">
          <div className="text-center max-w-4xl mx-auto">
            <h1 className="font-playball text-[34px] md:text-[50px] font-medium leading-[1.15] text-black">
              Best Indian Restaurant in Wollongong for Authentic Indian Food
            </h1>
            <ElementorDivider align="center" variant="dark" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">
            {signatureDishes.map((dish) => (
              <article
                key={dish.name}
                className="bg-white shadow-[0_0_10px_0_rgba(0,0,0,0.14)] p-5 flex flex-col items-center text-center"
              >
                <div className="w-[88%] aspect-square mb-4 overflow-hidden rounded-[100px] border-2 border-[#f99a08]">
                  <Image
                    src={dish.image}
                    alt={dish.alt}
                    width={400}
                    height={312}
                    sizes="(max-width: 640px) 78vw, (max-width: 1024px) 42vw, 240px"
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <h2 className="font-poppins text-[22px] sm:text-[24px] font-medium text-black mb-1.5 leading-snug">
                  {dish.name}
                </h2>
                <p className="font-poppins text-[15px] font-normal text-black leading-relaxed flex-1">
                  {dish.description}
                </p>
                <p className="font-poppins text-[16px] font-bold text-[#a15000] mt-2.5">
                  {dish.price}
                </p>
              </article>
            ))}
          </div>

          <div className="text-center mt-8">
            <Link
              href="/our-menu/"
              className="inline-block font-poppins text-[16px] font-medium bg-black hover:bg-[#f99a08] text-white hover:text-black rounded-[50px] px-8 py-3.5 transition-colors shadow-sm"
            >
              Our menu
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Welcome Full-Width Textured Banner (bg-new-img.jpg) */}
      <section
        className="relative py-[60px] px-5 bg-[#fffaf3] bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: "url('/media/wp-content/uploads/2023/11/bg-new-img.jpg')",
        }}
      >
        <div className="absolute inset-0 bg-black/30" />
        <div className="relative z-10 max-w-[1200px] mx-auto bg-black/75 rounded-[10px] shadow-[0_0_10px_0_rgba(249,154,8,0.93)] py-8 px-5 sm:px-14 text-center">
          <h2 className="font-playball text-[34px] md:text-[50px] font-medium text-[#f99a08] leading-[1.15]">
            Welcome to the Best Indian Restaurant in Wollongong
          </h2>
          <ElementorDivider align="center" variant="light" />
          <p className="font-poppins text-[16px] font-normal text-white leading-relaxed max-w-5xl mx-auto mt-4">
            Savour the taste of authentic and traditional Indian food at the best Indian
            restaurant in Wollongong. Our menu is the essence of traditional Indian food.
            Food prepared by our expert chefs will take your taste buds on a tour of
            authentic flavours. Whether you like mild curry or you are craving a spicy
            delight, we&apos;ve got you covered for all your food needs. Our commitment
            and dedication to offering you authentic and traditional food make us stand
            out. We prepare food with balanced spice on demand so that you can enjoy every
            bite. We are a welcoming spot for dining with family or friends — visit us
            and make your dining experience memorable.
          </p>
        </div>
      </section>

      {/* 4. About Us (#FFFAF3) */}
      <section className="py-[60px] px-5 bg-[#fffaf3]">
        <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <Image
              src="/media/wp-content/uploads/2023/11/abtus.png"
              alt="Authentic Indian cuisine at Crown Indian Cuisine Wollongong"
              width={614}
              height={480}
              sizes="(max-width: 1024px) 92vw, 480px"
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
                Crown Indian Cuisine is a dedicated restaurant in the heart of Wollongong
                to offer the experience of the best Indian food in Wollongong. We are
                popular for offering consistent taste and authenticity in our Indian
                foods. Taste the crunchiness of Aloo Samosa, the marvellous flavour of
                Chicken Seekh Kebab, Malai Kofta, and weekend breakfast specials from 9:00
                am on Saturday &amp; Sunday. We have a diverse menu to cater to all kinds
                of food preferences.
              </p>
              <p>
                As a leading restaurant in town, we prioritise understanding and
                fulfilling the diverse demands of our valuable customers. Our team
                dedicatedly works to provide you with authentic taste on your table.
                Crown Indian Cuisine offers experience, essence, and cultural
                understanding with its authentic Indian cuisine.
              </p>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/about-us/"
                className="inline-block font-poppins text-[16px] font-medium bg-black hover:bg-[#f99a08] text-white hover:text-black rounded-[50px] px-7 py-3 transition-colors"
              >
                Read More
              </Link>
              <Link
                href="/weekend-special/"
                className="inline-block font-poppins text-[16px] font-medium bg-[#f99a08] hover:bg-black text-black hover:text-white rounded-[50px] px-7 py-3 transition-colors"
              >
                Weekend Breakfast
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Why Choose Us (Textured background + white gold-glow cards) */}
      <section className="relative py-[60px] px-5 bg-white overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-35"
          style={{
            backgroundImage: "url('/media/wp-content/uploads/2023/11/new-bg001.jpg')",
          }}
        />
        <div className="relative z-10 max-w-[1200px] mx-auto">
          <div className="text-center mb-8">
            <h2 className="font-playball text-[34px] md:text-[50px] font-medium text-[#a15000] leading-tight">
              Why Choose Us
            </h2>
            <ElementorDivider align="center" variant="dark" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {whyChooseUs.map((item) => (
              <div
                key={item.title}
                className="bg-white rounded-[10px] shadow-[0_0_10px_0_rgba(249,154,8,0.58)] p-6 text-center flex flex-col items-center"
              >
                <div className="w-28 h-28 mb-4 rounded-[100px] border-2 border-[#f99a08] p-4 flex items-center justify-center bg-white">
                  <Image
                    src={item.icon}
                    alt={item.title}
                    width={96}
                    height={96}
                    sizes="96px"
                    className="w-full h-full object-contain"
                  />
                </div>
                <h3 className="font-poppins text-[22px] sm:text-[24px] font-medium text-black mb-1.5">
                  {item.title}
                </h3>
                <p className="font-poppins text-[15px] font-normal text-black leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. FAQ (Dynamic from MySQL / JSON / Admin FAQ Editor) */}
      <FaqAccordion faqs={homePage.faqs} title="FAQ" variant="live" />

      {/* 7. What Clients Say (Speech-bubble Carousel) */}
      <section className="py-[60px] px-5 bg-white">
        <div className="max-w-[1200px] mx-auto">
          <div className="text-center mb-10">
            <h2 className="font-playball text-[34px] md:text-[50px] font-medium text-black leading-tight">
              What Clients Say
            </h2>
            <ElementorDivider align="center" variant="dark" />
          </div>
          <TestimonialCarousel items={testimonials} />
        </div>
      </section>

      {/* 8. Contact Us + Enter Your Details (#FFFAF3) */}
      <ContactSplitSection
        variant="contact"
        pageTitle="Home Contact Form"
        leftHeading="Contact Us"
        formHeading="Enter Your Details"
      />
    </>
  );
}
