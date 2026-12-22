import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, ArrowRight } from "lucide-react";
import { formatDateAU, postsIndex, taxonomies } from "@/lib/data";
import { buildMetadata } from "@/lib/seo";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";

export const dynamicParams = false;

export async function generateStaticParams() {
  return taxonomies.tags.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tag = taxonomies.tags.find((t) => t.slug === slug);
  if (!tag) return {};
  return buildMetadata(
    {
      title: tag.seoTitle,
      description: tag.seoDescription || `Browse articles tagged ${tag.name} at Crown Indian Cuisine.`,
      canonical: tag.canonical,
    },
    tag.route
  );
}

export default async function TagArchivePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tag = taxonomies.tags.find((t) => t.slug === slug);
  if (!tag) notFound();

  const matchingPosts = postsIndex.filter((p) =>
    p.tags.some((t) => t.id === tag.id || t.slug === tag.slug)
  );

  return (
    <>
      <PageHeaderBanner
        title={`Tag: #${tag.name}`}
        subtitle={`Explore ${matchingPosts.length} articles tagged with ${tag.name}.`}
        breadcrumbLabel={`#${tag.name}`}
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
