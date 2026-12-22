import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, ArrowRight } from "lucide-react";
import { formatDateAU, postsIndex, taxonomies } from "@/lib/data";
import { buildMetadata } from "@/lib/seo";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";

export const dynamicParams = false;

function findCategory(slugParts: string[]) {
  const leaf = slugParts[slugParts.length - 1];
  return taxonomies.categories.find((c) => c.slug === leaf);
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
  const cat = findCategory(slug);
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
  const cat = findCategory(slug);
  if (!cat) notFound();

  const matchingPosts = postsIndex.filter((p) =>
    p.categories.some((c) => c.id === cat.id || c.slug === cat.slug)
  );

  return (
    <>
      <PageHeaderBanner
        title={`Category: ${cat.name}`}
        subtitle={cat.description || `Explore ${matchingPosts.length} articles in ${cat.name}.`}
        breadcrumbLabel={cat.name}
      />

      <section className="max-w-7xl mx-auto px-4 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {matchingPosts.map((post) => (
            <article
              key={post.id}
              className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col"
            >
              <Link href={post.route} className="aspect-[16/10] bg-gray-100 overflow-hidden block">
                <img
                  src={post.featuredImage}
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
                  <h2 className="text-lg font-bold text-[#141b38] mb-2">
                    <Link href={post.route} className="hover:text-[#d98200]">
                      {post.title}
                    </Link>
                  </h2>
                  {post.excerpt && (
                    <p className="text-sm text-gray-600 line-clamp-3">{post.excerpt}</p>
                  )}
                </div>
                <Link
                  href={post.route}
                  className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#d98200] hover:underline"
                >
                  Read Article <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
