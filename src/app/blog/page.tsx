import type { Metadata } from "next";
import { getPageBySlug } from "@/lib/data";
import { fetchPageFromDb, fetchPostsIndexFromDb, fetchTaxonomiesFromDb } from "@/lib/content.server";
import { buildMetadata } from "@/lib/seo";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { BlogContactSidebar } from "@/components/BlogContactSidebar";
import { BlogListClient } from "@/components/BlogListClient";

const staticPage = getPageBySlug("blog")!;

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = (await fetchPageFromDb("blog")) || staticPage;
  return buildMetadata(page.seo, "/blog/");
}

export default async function BlogPage() {
  const [postsIndex, taxonomies] = await Promise.all([
    fetchPostsIndexFromDb(),
    fetchTaxonomiesFromDb(),
  ]);

  return (
    <>
      <PageHeaderBanner
        title="Blog"
        breadcrumbLabel="Blog"
        bottomFill="white"
        titleFont="arizonia"
      />

      <section className="py-[60px] px-5 bg-white">
        <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Sidebar (33.3% matching live elementor-21 a399f55) */}
          <div className="lg:col-span-4 order-2 lg:order-1">
            <BlogContactSidebar pageTitle="Blog Sidebar Contact" />
          </div>

          {/* Right Blog Posts Column (66.7% matching live elementor-21 cf0e916) */}
          <div className="lg:col-span-8 order-1 lg:order-2">
            <BlogListClient posts={postsIndex} categories={taxonomies.categories} />
          </div>
        </div>
      </section>
    </>
  );
}
