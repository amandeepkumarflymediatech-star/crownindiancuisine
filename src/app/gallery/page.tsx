import type { Metadata } from "next";
import { getPageBySlug } from "@/lib/data";
import { fetchPageFromDb } from "@/lib/content.server";
import { buildMetadata } from "@/lib/seo";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { GalleryGrid, type GalleryPhoto } from "@/components/GalleryGrid";

const page = getPageBySlug("gallery")!;

export async function generateMetadata(): Promise<Metadata> {
  const p = (await fetchPageFromDb("gallery")) || page;
  return buildMetadata(p.seo, "/gallery/");
}

const LIVE_GALLERY_PHOTOS: GalleryPhoto[] = [
  {
    src: "/media/wp-content/uploads/2023/11/NUGGETS-CHIPS.jpg",
    alt: "Crispy fish fingers with French fries, ketchup, and tartar sauce on a wooden platter.",
  },
  {
    src: "/media/wp-content/uploads/2023/11/cal-chips.jpg",
    alt: "Crispy fried onion rings with spicy dipping sauce on lettuce bed at Crown Indian Cuisine.",
  },
  {
    src: "/media/wp-content/uploads/2023/11/buter-chiken-rice.jpg",
    alt: "Crown Indian Cuisine, authentic Indian dishes with naan, curry, rice, and spices.",
  },
  {
    src: "/media/wp-content/uploads/2023/11/non-veg-thali.jpg",
    alt: "Crown Indian Cuisine authentic Indian food platter with rice, curries, and naan bread.",
  },
  {
    src: "/media/wp-content/uploads/2023/11/chiken-noddle.jpg",
    alt: "Fresh Indian-style ramen noodles with vegetables and herbs from Crown Indian Cuisine.",
  },
  {
    src: "/media/wp-content/uploads/2023/11/chole-bhutre.jpg",
    alt: "Spicy chickpea curry with naan bread, authentic Indian cuisine from Crown Indian Cuisine.",
  },
  {
    src: "/media/wp-content/uploads/2023/11/chiken-fries-rice.jpg",
    alt: "Spicy grilled chicken drumsticks with flavored rice and salad, served with lemon wedges.",
  },
  {
    src: "/media/wp-content/uploads/2023/11/chann-masala.jpg",
    alt: "Spicy chickpea curry served in a white bowl with fresh herbs.",
  },
  {
    src: "/media/wp-content/uploads/2023/11/special-thali.jpg",
    alt: "Authentic Indian cuisine platter with curries, naan, rice, and spices.",
  },
  {
    src: "/media/wp-content/uploads/2023/11/dall-makhni.jpg",
    alt: "Spicy Indian lentil dal curry served with garnished cream and cilantro.",
  },
  {
    src: "/media/wp-content/uploads/2023/11/veg-thali.jpg",
    alt: "Spicy Indian curry platter with naan, rice, and fresh vegetables.",
  },
  {
    src: "/media/wp-content/uploads/2023/11/veg-fries-rice.jpg",
    alt: "Steamed Indian vegetable rice biryani with spices, vegetables, and herbs.",
  },
  {
    src: "/media/wp-content/uploads/2023/11/veg-mach.jpg",
    alt: "Vegetable manchurian balls in spicy curry sauce served with fresh herbs.",
  },
  {
    src: "/media/wp-content/uploads/2023/11/veg-noddle.jpg",
    alt: "Stir-fried Indian noodles with vegetables and spicy sauce.",
  },
  {
    src: "/media/wp-content/uploads/2023/11/Fish-Jalfrez.jpg",
    alt: "Authentic Indian fish curry served with fresh vegetables and rice.",
  },
];

function getGalleryPhotos(): GalleryPhoto[] {
  const seen = new Set<string>(LIVE_GALLERY_PHOTOS.map((p) => p.src));
  const out: GalleryPhoto[] = [...LIVE_GALLERY_PHOTOS];
  for (const sec of page.sections) {
    for (const img of sec.images || []) {
      const src = img.nextPublicPath || img.src;
      if (src && !seen.has(src)) {
        seen.add(src);
        out.push({ src, alt: img.alt || "Crown Indian Cuisine" });
      }
    }
  }
  return out;
}

export default function GalleryPage() {
  const photos = getGalleryPhotos();

  return (
    <>
      <PageHeaderBanner
        title="Gallery"
        breadcrumbLabel="Gallery"
        bottomFill="white"
        titleFont="arizonia"
      />

      <section className="py-[60px] px-5 bg-white">
        <div className="max-w-[1200px] mx-auto">
          <GalleryGrid images={photos} columns={4} liveStyle />
        </div>
      </section>
    </>
  );
}
