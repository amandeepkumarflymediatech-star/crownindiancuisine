import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, ArrowRight } from "lucide-react";
import { formatDateAU, taxonomies } from "@/lib/data";
import { fetchPostsIndexFromDb, fetchTaxonomiesFromDb } from "@/lib/content.server";
import { buildMetadata } from "@/lib/seo";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";

export const dynamicParams = true;
export const dynamic = "force-dynamic";

function findCategoryFromList(
  list: typeof taxonomies.categories,
  slugParts: string[]
) {
  const leaf = slugParts[slugParts.length - 1];
  return list.find((c) => c.slug === leaf);
}

export async function generateStaticParams() {
  return taxonomies.categories.map((c) => {
    const parts = c.route.replace(/^\/category\/|\/$/g, "").split("/");
    return { slug: parts };
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tax = await fetchTaxonomiesFromDb();
  const cat = findCategoryFromList(tax.categories, slug);
  if (!cat) return {};
  return buildMetadata(
    {
      title: cat.seoTitle,
      description: cat.seoDescription || `Browse ${cat.name} articles at Crown Indian Cuisine.`,
      canonical: cat.canonical,
    },
    cat.route
  );
}

export default async function CategoryArchivePage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const [tax, posts] = await Promise.all([
    fetchTaxonomiesFromDb(),
    fetchPostsIndexFromDb(),
  ]);
  const cat = findCategoryFromList(tax.categories, slug);
  if (!cat) notFound();

  const matchingPosts = posts.filter((p) =>
    p.categories.some((c) => c.id === cat.id || c.slug === cat.slug)
  );

  return (
    <>
      <PageHeaderBanner
        title={`Category: ${cat.name}`}
        subtitle={cat.description || `Explore ${matchingPosts.length} articles in ${cat.name}.`}
        breadcrumbLabel={cat.name}
        bottomFill="white"
        titleFont="arizonia"
      />

      <section className="max-w-[1200px] mx-auto px-5 py-14 font-poppins">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {matchingPosts.map((post) => (
            <article
              key={post.id}
              className="bg-white border border-gray-200 rounded-[10px] overflow-hidden shadow-[0_0_10px_0_rgba(0,0,0,0.14)] hover:shadow-[0_0_14px_0_rgba(249,154,8,0.35)] transition-all flex flex-col"
            >
              <Link href={post.route} className="aspect-[20/11] bg-gray-100 overflow-hidden block">
                <img
                  src={post.featuredImage || "/media/wp-content/uploads/2023/11/logonrew-1.png"}
                  alt={post.featuredAlt || post.title}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </Link>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-gray-500 flex items-center gap-1 mb-2">
                    <Calendar className="w-3.5 h-3.5 text-[#f99a08]" />
                    {formatDateAU(post.date)}
                  </p>
                  <h2 className="text-lg font-semibold text-black mb-2">
                    <Link href={post.route} className="hover:text-[#f99a08]">
                      {post.title}
                    </Link>
                  </h2>
                  {post.excerpt && (
                    <p className="text-sm text-gray-600 line-clamp-3">{post.excerpt}</p>
                  )}
                </div>
                <Link
                  href={post.route}
                  className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#f99a08] hover:underline"
                >
                  Read More <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
