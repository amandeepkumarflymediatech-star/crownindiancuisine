"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Calendar, Clock, Eye } from "lucide-react";
import type { PostSummary, TaxonomyTerm } from "@/lib/data";

const PER_PAGE = 6;

export function BlogListClient({
  posts,
  categories,
}: {
  posts: PostSummary[];
  categories: TaxonomyTerm[];
}) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      const matchesCat =
        selectedCategory === "all" ||
        p.categories.some((c) => c.slug === selectedCategory);
      const matchesQ =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  }, [posts, search, selectedCategory]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const pagePosts = filtered.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);

  const goPage = (nextPage: number) => {
    setPage(nextPage);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 320, behavior: "smooth" });
    }
  };

  return (
    <div className="space-y-8 font-poppins">
      {/* Compact Search & Category Filter */}
      {/* <div className="bg-gray-50 border border-gray-200 rounded-[10px] p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            placeholder={`Search ${posts.length} articles about Indian food, recipes & dining...`}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 rounded-full bg-white border border-gray-200 text-sm focus:outline-none focus:border-[#f99a08]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setPage(1);
            }}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
              selectedCategory === "all"
                ? "bg-[#f99a08] text-black"
                : "bg-white text-black border border-gray-200 hover:border-[#f99a08]"
            }`}
          >
            All ({posts.length})
          </button>
          {categories
            .filter((c) => c.count > 0)
            .map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.slug);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  selectedCategory === cat.slug
                    ? "bg-[#f99a08] text-black"
                    : "bg-white text-black border border-gray-200 hover:border-[#f99a08]"
                }`}
              >
                {cat.name} ({cat.count})
              </button>
            ))}
        </div>
      </div> */}

      {/* Single-Column Classic Feed matching live Elementor .elementor-grid-1 */}
      <div className="space-y-[35px]">
        {pagePosts.map((post) => (
          <article
            key={post.id}
            className="bg-white rounded-[10px] overflow-hidden shadow-[0_0_10px_0_rgba(0,0,0,0.22)] transition-shadow hover:shadow-[0_0_14px_0_rgba(0,0,0,0.28)]"
          >
            <Link
              href={post.route}
              className="block w-full aspect-[20/11] bg-gray-100 overflow-hidden"
            >
              <img
                src={post.featuredImage || "/media/wp-content/uploads/2023/11/logonrew-1.png"}
                alt={post.featuredAlt || post.title}
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.src = "/media/wp-content/uploads/2023/11/logonrew-1.png";
                }}
                className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
              />
            </Link>

            <div className="p-5 sm:p-6">
              <h2 className="text-[20px] sm:text-[22px] font-semibold text-black leading-snug mb-1.5">
                <Link
                  href={post.route}
                  className="hover:text-[#f99a08] transition-colors"
                >
                  {post.title}
                </Link>
              </h2>

              <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 mb-2.5">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#f99a08]" />
                  {new Date(post.date).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
                <span>///</span>
                <span className="inline-flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5 text-[#f99a08]" />
                  {(post.viewCount || 0).toLocaleString()}
                </span>
                <span>///</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#f99a08]" />
                  {post.readingMinutes} min read
                </span>
              </div>

              {post.excerpt && (
                <p className="text-[15px] text-black leading-relaxed mb-3 line-clamp-3">
                  {post.excerpt}
                </p>
              )}

              <Link
                href={post.route}
                className="inline-block text-[17px] font-medium text-[#f99a08] hover:underline"
              >
                Read More »
              </Link>
            </div>
          </article>
        ))}
      </div>

      {/* Pagination matching live .elementor-pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 flex-wrap pt-2 text-[18px] font-medium">
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => goPage(Math.max(1, currentPage - 1))}
            className="text-black hover:text-[#f99a08] disabled:opacity-40 cursor-pointer"
          >
            « Previous
          </button>

          <span className="text-sm text-gray-600 px-2">
            Page{" "}
            <strong className="text-[#f99a08] font-semibold">{currentPage}</strong> of{" "}
            {totalPages}
          </span>

          <button
            type="button"
            disabled={currentPage === totalPages}
            onClick={() => goPage(Math.min(totalPages, currentPage + 1))}
            className="text-black hover:text-[#f99a08] disabled:opacity-40 cursor-pointer"
          >
            Next »
          </button>
        </div>
      )}
    </div>
  );
}
