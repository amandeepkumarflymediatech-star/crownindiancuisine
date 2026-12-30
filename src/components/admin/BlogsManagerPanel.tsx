"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Save,
  Trash2,
  ExternalLink,
  Eye,
  Search,
  FileText,
  Pencil,
  Loader2,
  Globe,
} from "lucide-react";
import { AdminPagination } from "./AdminPagination";
import { RichHtmlEditor } from "./RichHtmlEditor";
import { InlineFaqEditor } from "./InlineFaqEditor";
import { ImageUploadField } from "./ImageUploadField";
import type { PageFaq } from "@/lib/data";
import type { CategoryOption, PostSummaryItem } from "./types";

interface BlogFormState {
  id?: number;
  title: string;
  slug: string;
  excerpt: string;
  articleHtml: string;
  featuredImage: string;
  featuredAlt: string;
  authorName: string;
  date: string;
  readingMinutes: number;
  viewCount: number;
  faqs: PageFaq[];
  categoryIds: number[];
  tagsText: string;
  seoTitle: string;
  seoDescription: string;
  canonical: string;
  robots: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  jsonLdRaw: string;
}

const emptyBlogForm: BlogFormState = {
  title: "",
  slug: "",
  excerpt: "",
  articleHtml: "",
  featuredImage: "",
  featuredAlt: "",
  authorName: "Crown Indian Cuisine",
  date: "",
  readingMinutes: 3,
  viewCount: 0,
  faqs: [],
  categoryIds: [],
  tagsText: "",
  seoTitle: "",
  seoDescription: "",
  canonical: "",
  robots: "index, follow",
  ogTitle: "",
  ogDescription: "",
  ogImage: "",
  jsonLdRaw: "",
};

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function BlogsManagerPanel({
  posts,
  categories,
  onReload,
  showToast,
}: {
  posts: PostSummaryItem[];
  categories: CategoryOption[];
  onReload: () => Promise<void>;
  showToast: (type: "ok" | "err", text: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [listPage, setListPage] = useState(1);
  const [form, setForm] = useState<BlogFormState>(emptyBlogForm);
  const [previewHtml, setPreviewHtml] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [loadingPost, setLoadingPost] = useState(false);
  const didAutoLoadRef = useRef(false);
  const editorRef = useRef<HTMLFormElement>(null);
  const PER_PAGE = 8;

  useEffect(() => {
    if (!didAutoLoadRef.current && posts.length > 0 && !form.id) {
      didAutoLoadRef.current = true;
      void loadPost(posts[0].slug, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) => p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q)
    );
  }, [posts, search]);

  const totalListPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safeListPage = Math.min(listPage, totalListPages);
  const paginatedPosts = filtered.slice(
    (safeListPage - 1) * PER_PAGE,
    safeListPage * PER_PAGE
  );

  async function loadPost(slug: string, scrollIntoView = true) {
    setLoadingPost(true);
    try {
      const res = await fetch(`/api/admin/posts/?slug=${encodeURIComponent(slug)}`);
      if (!res.ok) {
        showToast("err", "Failed to load blog post.");
        return;
      }
      const { post } = await res.json();
      setForm({
        id: post.id,
        title: post.title || "",
        slug: post.slug || "",
        excerpt: post.excerpt || "",
        articleHtml: post.articleHtml || "",
        featuredImage: post.featuredImage || "",
        featuredAlt: post.featuredAlt || "",
        authorName: post.author?.name || "Crown Indian Cuisine",
        date: post.date ? String(post.date).slice(0, 10) : "",
        readingMinutes: Number(post.readingMinutes || 1),
        viewCount: Number(post.viewCount || 0),
        faqs: post.faqs || [],
        categoryIds: (post.categories || []).map((c: CategoryOption) => c.id),
        tagsText: (post.tags || []).map((t: { name: string }) => t.name).join(", "),
        seoTitle: post.seo?.title || "",
        seoDescription: post.seo?.description || "",
        canonical: post.seo?.canonical || "",
        robots: (post.seo?.robots || ["index, follow"]).join(", "),
        ogTitle: post.seo?.ogTitle || "",
        ogDescription: post.seo?.ogDescription || "",
        ogImage: post.seo?.ogImage || "",
        jsonLdRaw: post.seo?.jsonLd?.length
          ? JSON.stringify(post.seo.jsonLd, null, 2)
          : "",
      });
      setPreviewHtml(false);
      if (scrollIntoView) {
        editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } finally {
      setLoadingPost(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/posts/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: form.id,
          title: form.title,
          slug: form.slug || slugify(form.title),
          excerpt: form.excerpt,
          articleHtml: form.articleHtml,
          featuredImage: form.featuredImage,
          featuredAlt: form.featuredAlt,
          authorName: form.authorName,
          date: form.date || undefined,
          readingMinutes: Number(form.readingMinutes || 0) || undefined,
          viewCount: Number(form.viewCount || 0),
          faqs: form.faqs,
          categoryIds: form.categoryIds,
          tagNames: form.tagsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          seoTitle: form.seoTitle,
          seoDescription: form.seoDescription,
          canonical: form.canonical,
          robots: form.robots,
          ogTitle: form.ogTitle,
          ogDescription: form.ogDescription,
          ogImage: form.ogImage,
          jsonLdRaw: form.jsonLdRaw,
        }),
      });
      const raw = await res.text();
      let data: { ok?: boolean; id?: number; slug?: string; error?: string } = {};
      try {
        data = JSON.parse(raw);
      } catch {
        data = {
          error: `Save failed (HTTP ${res.status}): ${raw.slice(0, 140) || "Invalid server response"}`,
        };
      }
      if (!res.ok || !data.slug) {
        showToast("err", data.error || `Failed to save blog (HTTP ${res.status}).`);
      } else {
        showToast("ok", `Saved blog "/${data.slug}/"!`);
        await onReload();
        await loadPost(data.slug, false);
      }
    } catch (err) {
      showToast(
        "err",
        err instanceof Error ? err.message : "Network error while saving blog."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deletePostById(id: number, slug: string, title: string) {
    if (!confirm(`Delete "${title}" permanently?`)) return;
    const res = await fetch(
      `/api/admin/posts/?id=${id}&slug=${encodeURIComponent(slug)}`,
      { method: "DELETE" }
    );
    const data = await res.json();
    if (!res.ok) {
      showToast("err", data.error || "Delete failed");
      return;
    }
    showToast("ok", `Deleted blog "${title}".`);
    if (form.id === id) setForm({ ...emptyBlogForm, date: new Date().toISOString().slice(0, 10) });
    await onReload();
  }

  async function handleDelete() {
    if (!form.id) return;
    await deletePostById(form.id, form.slug, form.title);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Post List */}
      <div className="lg:col-span-4 bg-white border border-gray-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-bold text-[#141b38] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#f99a08]" /> Blogs ({posts.length})
          </h2>
          <button
            type="button"
            onClick={() => {
              didAutoLoadRef.current = true;
              setForm({
                ...emptyBlogForm,
                date: new Date().toISOString().slice(0, 10),
              });
              setPreviewHtml(false);
            }}
            className="inline-flex items-center gap-1 bg-[#f99a08] hover:bg-[#e08900] text-black text-xs font-bold px-3 py-1.5 rounded-full cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> New Blog
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            placeholder="Filter blogs..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setListPage(1);
            }}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:border-[#f99a08]"
          />
        </div>

        {/* Paginated Post List (All Devices, No Scroll) */}
        <div className="divide-y divide-gray-100">
          {paginatedPosts.map((p) => (
            <div
              key={p.id}
              className={`py-2.5 px-2.5 rounded-lg transition-colors flex items-center justify-between gap-2 ${
                form.slug === p.slug ? "bg-amber-50 border border-amber-200" : "hover:bg-gray-50"
              }`}
            >
              <button
                type="button"
                onClick={() => loadPost(p.slug)}
                className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
              >
                <img
                  src={p.featuredImage || "/media/wp-content/uploads/2023/11/logonrew-1.png"}
                  alt={p.title}
                  onError={(e) => {
                    e.currentTarget.src = "/media/wp-content/uploads/2023/11/logonrew-1.png";
                  }}
                  className="w-12 h-9 rounded-md object-cover bg-gray-100 border border-gray-200 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#141b38] line-clamp-2">
                    {p.title}
                  </p>
                  <div className="flex items-center gap-2 text-[11px] text-gray-500 mt-0.5">
                    <span className="truncate">/{p.slug}/</span>
                    <span className="inline-flex items-center gap-1 text-[#d98200] font-semibold shrink-0">
                      <Eye className="w-3 h-3" /> {(p.viewCount || 0).toLocaleString()}
                    </span>
                  </div>
                </div>
              </button>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  title="Edit Blog"
                  onClick={() => loadPost(p.slug)}
                  className="p-1.5 rounded-lg text-gray-600 hover:text-[#141b38] hover:bg-amber-100 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <Link
                  href={`/${p.slug}/`}
                  target="_blank"
                  title="View Live"
                  className="p-1.5 rounded-lg text-gray-500 hover:text-[#d98200] hover:bg-white"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  title="Delete Blog"
                  onClick={() => deletePostById(p.id, p.slug, p.title)}
                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <AdminPagination
          page={safeListPage}
          totalItems={filtered.length}
          perPage={PER_PAGE}
          onPageChange={setListPage}
        />
      </div>

      {/* Right Editor */}
      <form
        ref={editorRef}
        onSubmit={handleSave}
        className="lg:col-span-8 bg-white border border-gray-200 rounded-2xl p-4 sm:p-6 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-xl font-bold text-[#141b38]">
              {form.id ? `Edit Blog (#${form.id})` : "Create New Blog Post"}
            </h2>
            {loadingPost && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#d98200] bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                <Loader2 className="w-3 h-3 animate-spin" /> Loading post...
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            {form.slug && (
              <Link
                href={`/${form.slug}/`}
                target="_blank"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#d98200] hover:underline"
              >
                View Live <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
            {form.id && (
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold px-3 py-1.5 rounded-full cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">
              Post Title *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => {
                const title = e.target.value;
                setForm((f) => ({
                  ...f,
                  title,
                  slug: f.id ? f.slug : slugify(title),
                }));
              }}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#f99a08]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">
              URL Slug *
            </label>
            <input
              type="text"
              required
              value={form.slug}
              onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#f99a08]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <ImageUploadField
            label="Featured Image (URL or Local Upload)"
            value={form.featuredImage}
            onUploadingChange={setUploadingImage}
            onChange={(url) =>
              setForm((f) => {
                const prevImg = f.featuredImage;
                const defaultLogo = "/media/wp-content/uploads/2023/11/logonrew-1.png";
                const shouldSyncOg =
                  !f.ogImage || f.ogImage === prevImg || f.ogImage === defaultLogo;
                return {
                  ...f,
                  featuredImage: url,
                  ogImage: shouldSyncOg ? url : f.ogImage,
                };
              })
            }
            placeholder="Click Upload Local or paste image URL..."
            onNotify={showToast}
          />

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">
                Featured Image Alt Text
              </label>
              <input
                type="text"
                value={form.featuredAlt}
                onChange={(e) => setForm((f) => ({ ...f, featuredAlt: e.target.value }))}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:outline-none focus:border-[#f99a08]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">
                  Author Name
                </label>
                <input
                  type="text"
                  value={form.authorName}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, authorName: e.target.value }))
                  }
                  placeholder="Crown Indian Cuisine"
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:outline-none focus:border-[#f99a08]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">
                  Publish Date
                </label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:outline-none focus:border-[#f99a08]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">
                  Reading Time (min)
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.readingMinutes}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      readingMinutes: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:outline-none focus:border-[#f99a08]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">
                  Dynamic Viewer Count
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.viewCount}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      viewCount: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:outline-none focus:border-[#f99a08]"
                />
              </div>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-600 mb-1">Excerpt</label>
          <textarea
            rows={2}
            value={form.excerpt}
            onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))}
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:outline-none focus:border-[#f99a08]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-bold text-gray-600">
              Article Body (HTML) — CKEditor
            </label>
            <button
              type="button"
              onClick={() => setPreviewHtml((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#d98200] hover:underline cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              {previewHtml ? "Back to CKEditor" : "Live Preview"}
            </button>
          </div>
          {previewHtml ? (
            <div
              className="wp-prose border border-gray-200 rounded-xl p-4 min-h-[240px] bg-gray-50"
              dangerouslySetInnerHTML={{ __html: form.articleHtml }}
            />
          ) : (
            <RichHtmlEditor
              key={`blog-editor-${form.id || "new"}`}
              value={form.articleHtml}
              onChange={(html) => setForm((f) => ({ ...f, articleHtml: html }))}
              placeholder="Write your blog article here..."
            />
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1.5">
              Categories
            </label>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const checked = form.categoryIds.includes(cat.id);
                return (
                  <label
                    key={cat.id}
                    className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border cursor-pointer ${
                      checked
                        ? "bg-[#f99a08]/15 border-[#f99a08] text-[#141b38] font-semibold"
                        : "bg-gray-50 border-gray-200 text-gray-600"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          categoryIds: e.target.checked
                            ? [...f.categoryIds, cat.id]
                            : f.categoryIds.filter((id) => id !== cat.id),
                        }))
                      }
                      className="hidden"
                    />
                    {cat.name}
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">
              Tags (comma-separated)
            </label>
            <input
              type="text"
              placeholder="indian food, wollongong, butter chicken"
              value={form.tagsText}
              onChange={(e) => setForm((f) => ({ ...f, tagsText: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:outline-none focus:border-[#f99a08]"
            />
          </div>
        </div>

        {/* Post SEO */}
        <div className="bg-[#fffaf2] border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="font-bold text-base text-[#141b38]">
              Blog Post SEO &amp; Open Graph Metadata
            </h3>
            <span className="text-[11px] text-gray-500">
              All fields save to MySQL &amp; JSON store
            </span>
          </div>

          {/* Live Google SERP Preview */}
          <div className="rounded-xl bg-white border border-gray-200 p-4 space-y-1">
            <p className="text-[11px] text-gray-500 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[#f99a08]" />
              {form.canonical || `https://crownindiancuisine.com.au/${form.slug || "new-blog"}/`}
            </p>
            <p className="text-base font-medium text-[#1a0dab] truncate">
              {form.seoTitle || form.title || "Blog Post SEO Title"}
            </p>
            <p className="text-xs text-[#4d5156] line-clamp-2">
              {form.seoDescription ||
                form.excerpt ||
                "Meta description preview will appear here..."}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">
                SEO Title ({form.seoTitle.length}/60)
              </label>
              <input
                type="text"
                value={form.seoTitle}
                onChange={(e) => setForm((f) => ({ ...f, seoTitle: e.target.value }))}
                className="w-full rounded-xl bg-white border border-gray-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">Robots</label>
              <input
                type="text"
                value={form.robots}
                onChange={(e) => setForm((f) => ({ ...f, robots: e.target.value }))}
                className="w-full rounded-xl bg-white border border-gray-200 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">
              Meta Description ({form.seoDescription.length}/160)
            </label>
            <textarea
              rows={2}
              value={form.seoDescription}
              onChange={(e) =>
                setForm((f) => ({ ...f, seoDescription: e.target.value }))
              }
              className="w-full rounded-xl bg-white border border-gray-200 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">
                Open Graph Title (og:title)
              </label>
              <input
                type="text"
                value={form.ogTitle}
                onChange={(e) => setForm((f) => ({ ...f, ogTitle: e.target.value }))}
                placeholder="Defaults to SEO Title"
                className="w-full rounded-xl bg-white border border-gray-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">
                Canonical URL
              </label>
              <input
                type="text"
                value={form.canonical}
                onChange={(e) => setForm((f) => ({ ...f, canonical: e.target.value }))}
                className="w-full rounded-xl bg-white border border-gray-200 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">
                Open Graph Description (og:description)
              </label>
              <textarea
                rows={3}
                value={form.ogDescription}
                onChange={(e) =>
                  setForm((f) => ({ ...f, ogDescription: e.target.value }))
                }
                placeholder="Defaults to Meta Description"
                className="w-full rounded-xl bg-white border border-gray-200 px-3.5 py-2 text-sm"
              />
            </div>
            <ImageUploadField
              label="OG Image (URL or Local Upload)"
              value={form.ogImage}
              onUploadingChange={setUploadingImage}
              onChange={(url) => setForm((f) => ({ ...f, ogImage: url }))}
              onNotify={showToast}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">
              Custom JSON-LD Schema (JSON)
            </label>
            <textarea
              rows={3}
              value={form.jsonLdRaw}
              onChange={(e) => setForm((f) => ({ ...f, jsonLdRaw: e.target.value }))}
              className="w-full rounded-xl bg-white border border-gray-200 px-3.5 py-2 text-xs font-mono"
            />
          </div>
        </div>

        <InlineFaqEditor
          faqs={form.faqs}
          onChange={(nextFaqs) => setForm((f) => ({ ...f, faqs: nextFaqs }))}
          heading="Blog Post FAQs"
        />

        <button
          type="submit"
          disabled={saving || uploadingImage}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#f99a08] hover:bg-[#e08900] disabled:opacity-60 text-black font-bold px-6 py-3 rounded-full cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {uploadingImage
            ? "Waiting for image upload..."
            : saving
            ? "Saving..."
            : form.id
            ? "Update Blog & SEO"
            : "Publish Blog Post"}
        </button>
      </form>
    </div>
  );
}
