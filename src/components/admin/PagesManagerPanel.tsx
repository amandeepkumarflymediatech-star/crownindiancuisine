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
  Layers,
} from "lucide-react";
import { AdminPagination } from "./AdminPagination";
import { RichHtmlEditor } from "./RichHtmlEditor";
import { InlineFaqEditor } from "./InlineFaqEditor";
import { ImageUploadField } from "./ImageUploadField";
import type { PageFaq } from "@/lib/data";
import type { PageListItem } from "./types";

interface PageFormState {
  isNew: boolean;
  slug: string;
  route: string;
  wpTitle: string;
  html: string;
  faqs: PageFaq[];
  seoTitle: string;
  description: string;
  canonical: string;
  robotsText: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  jsonLdRaw: string;
}

const emptyPageForm: PageFormState = {
  isNew: true,
  slug: "",
  route: "",
  wpTitle: "",
  html: "",
  faqs: [],
  seoTitle: "",
  description: "",
  canonical: "",
  robotsText: "index, follow",
  ogTitle: "",
  ogDescription: "",
  ogImage: "",
  jsonLdRaw: "",
};

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function PagesManagerPanel({
  pages,
  initialSlug,
  onSaved,
  showToast,
}: {
  pages: PageListItem[];
  initialSlug?: string;
  onSaved: () => Promise<void>;
  showToast: (type: "ok" | "err", text: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [listPage, setListPage] = useState(1);
  const [form, setForm] = useState<PageFormState>(emptyPageForm);
  const [previewHtml, setPreviewHtml] = useState(false);
  const [saving, setSaving] = useState(false);
  const didAutoLoadRef = useRef(false);
  const PER_PAGE = 8;

  async function loadPageDetail(slug: string) {
    const res = await fetch(`/api/admin/pages/?slug=${encodeURIComponent(slug)}`);
    if (!res.ok) {
      showToast("err", "Failed to load page details.");
      return;
    }
    const { page } = await res.json();
    setForm({
      isNew: false,
      slug: page.slug,
      route: page.route,
      wpTitle: page.wpTitle || "",
      html: page.html || "",
      faqs: page.faqs || [],
      seoTitle: page.seo?.title || "",
      description: page.seo?.description || "",
      canonical: page.seo?.canonical || "",
      robotsText: (page.seo?.robots || ["index, follow"]).join(", "),
      ogTitle: page.seo?.ogTitle || "",
      ogDescription: page.seo?.ogDescription || "",
      ogImage: page.seo?.ogImage || "",
      jsonLdRaw: page.seo?.jsonLd?.length
        ? JSON.stringify(page.seo.jsonLd, null, 2)
        : "",
    });
    setPreviewHtml(false);
  }

  useEffect(() => {
    if (initialSlug) {
      didAutoLoadRef.current = true;
      loadPageDetail(initialSlug);
    } else if (!didAutoLoadRef.current && pages.length > 0) {
      didAutoLoadRef.current = true;
      loadPageDetail(pages[0].slug);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSlug, pages.length]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pages;
    return pages.filter(
      (p) =>
        p.wpTitle.toLowerCase().includes(q) ||
        p.route.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
    );
  }, [pages, search]);

  const totalListPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safeListPage = Math.min(listPage, totalListPages);
  const paginatedPages = filtered.slice(
    (safeListPage - 1) * PER_PAGE,
    safeListPage * PER_PAGE
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/pages/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: form.slug || slugify(form.wpTitle),
          route: form.route || undefined,
          wpTitle: form.wpTitle,
          html: form.html,
          faqs: form.faqs,
          robotsText: form.robotsText,
          jsonLdRaw: form.jsonLdRaw,
          seo: {
            title: form.seoTitle || form.wpTitle,
            description: form.description,
            canonical: form.canonical,
            ogTitle: form.ogTitle,
            ogDescription: form.ogDescription,
            ogImage: form.ogImage,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Failed to save page.");
      } else {
        showToast("ok", `Saved "${form.wpTitle}" (${data.route}) to MySQL!`);
        await onSaved();
        await loadPageDetail(data.slug);
      }
    } finally {
      setSaving(false);
    }
  }

  async function deletePageBySlug(slugToDelete: string, titleToDelete: string) {
    if (!slugToDelete || slugToDelete === "home") return;
    if (!confirm(`Delete page "${titleToDelete}" permanently?`)) return;
    const res = await fetch(`/api/admin/pages/?slug=${encodeURIComponent(slugToDelete)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const data = await res.json();
      showToast("err", data.error || "Delete failed");
      return;
    }
    showToast("ok", `Deleted page "${titleToDelete}".`);
    if (form.slug === slugToDelete) setForm(emptyPageForm);
    await onSaved();
  }

  async function handleDelete() {
    if (form.isNew || !form.slug || form.slug === "home") return;
    await deletePageBySlug(form.slug, form.wpTitle);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left List (All Pages) */}
      <div className="lg:col-span-4 bg-white border border-gray-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-bold text-[#141b38] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#f99a08]" /> Pages ({pages.length})
          </h2>
          <button
            type="button"
            onClick={() => {
              setForm(emptyPageForm);
              setPreviewHtml(false);
            }}
            className="inline-flex items-center gap-1 bg-[#f99a08] hover:bg-[#e08900] text-black text-xs font-bold px-3 py-1.5 rounded-full cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> New Page
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            placeholder="Filter pages..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setListPage(1);
            }}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:border-[#f99a08]"
          />
        </div>

        {/* Paginated Page List (All Devices, No Scroll) */}
        <div className="divide-y divide-gray-100">
          {paginatedPages.map((p) => (
            <div
              key={p.slug}
              className={`py-2.5 px-3 rounded-lg transition-colors flex items-center justify-between gap-2 ${
                form.slug === p.slug && !form.isNew
                  ? "bg-amber-50 border border-amber-200"
                  : "hover:bg-gray-50"
              }`}
            >
              <button
                type="button"
                onClick={() => loadPageDetail(p.slug)}
                className="flex-1 min-w-0 text-left cursor-pointer"
              >
                <p className="text-sm font-semibold text-[#141b38] truncate">
                  {p.wpTitle}
                </p>
                <p className="text-xs text-gray-500 font-mono truncate">{p.route}</p>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <Link
                  href={p.route}
                  target="_blank"
                  title="View Live"
                  className="p-1.5 rounded-lg text-gray-500 hover:text-[#d98200] hover:bg-white"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
                {p.slug !== "home" && (
                  <button
                    type="button"
                    title="Delete Page"
                    onClick={() => deletePageBySlug(p.slug, p.wpTitle)}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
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

      {/* Right Page Content & SEO Editor */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-8 bg-white border border-gray-200 rounded-2xl p-4 sm:p-6 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
          <div>
            <h2 className="text-xl font-bold text-[#141b38]">
              {form.isNew ? "Create New Dynamic Page" : `Edit Page: ${form.wpTitle}`}
            </h2>
            {!form.isNew && (
              <p className="text-xs text-gray-500 font-mono mt-0.5">{form.route}</p>
            )}
          </div>
          <div className="flex items-center gap-3">
            {form.route && (
              <Link
                href={form.route}
                target="_blank"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#d98200] hover:underline"
              >
                View Live <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
            {!form.isNew && form.slug !== "home" && (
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
              Page Title *
            </label>
            <input
              type="text"
              required
              value={form.wpTitle}
              onChange={(e) => {
                const title = e.target.value;
                setForm((f) => ({
                  ...f,
                  wpTitle: title,
                  slug: f.isNew ? slugify(title) : f.slug,
                  route: f.isNew ? `/${slugify(title)}/` : f.route,
                }));
              }}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#f99a08]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">
              Slug *
            </label>
            <input
              type="text"
              required
              disabled={!form.isNew}
              value={form.slug}
              onChange={(e) => {
                const s = slugify(e.target.value);
                setForm((f) => ({ ...f, slug: s, route: s === "home" ? "/" : `/${s}/` }));
              }}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm font-mono disabled:bg-gray-100"
            />
          </div>
        </div>

        {/* Google Search SERP Live Preview (Read Mode) */}
        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Search Engine Snippet Preview
          </p>
          <p className="text-xs text-emerald-700 font-mono truncate">
            {form.canonical || `https://crownindiancuisine.com.au${form.route || "/"}`}
          </p>
          <p className="text-base font-semibold text-blue-700 truncate">
            {form.seoTitle || form.wpTitle || "Page SEO Title"}
          </p>
          <p className="text-xs text-gray-600 line-clamp-2">
            {form.description || "Meta description preview will appear here..."}
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-bold text-gray-600">
              Page HTML Content (for dynamic/suburb/special pages)
            </label>
            <button
              type="button"
              onClick={() => setPreviewHtml((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#d98200] hover:underline cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              {previewHtml ? "Edit in CKEditor" : "Live Preview"}
            </button>
          </div>
          {previewHtml ? (
            <div
              className="wp-prose border border-gray-200 rounded-xl p-4 min-h-[220px] bg-gray-50"
              dangerouslySetInnerHTML={{ __html: form.html }}
            />
          ) : (
            <RichHtmlEditor
              key={`page-editor-${form.isNew ? "new" : form.slug}`}
              value={form.html}
              onChange={(html) => setForm((f) => ({ ...f, html }))}
              placeholder="Write or edit page content here..."
            />
          )}
        </div>

        {/* Dynamic Page SEO */}
        <div className="bg-[#fffaf2] border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-4">
          <h3 className="font-bold text-base text-[#141b38]">
            Dynamic SEO &amp; Open Graph Metadata
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">
                SEO Title ({form.seoTitle.length}/60)
              </label>
              <input
                type="text"
                required
                value={form.seoTitle}
                onChange={(e) => setForm((f) => ({ ...f, seoTitle: e.target.value }))}
                className="w-full rounded-xl bg-white border border-gray-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">
                Robots
              </label>
              <input
                type="text"
                value={form.robotsText}
                onChange={(e) => setForm((f) => ({ ...f, robotsText: e.target.value }))}
                className="w-full rounded-xl bg-white border border-gray-200 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">
              Meta Description ({form.description.length}/160)
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full rounded-xl bg-white border border-gray-200 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
            <ImageUploadField
              label="Open Graph Image (URL or Local Upload)"
              value={form.ogImage}
              onChange={(url) => setForm((f) => ({ ...f, ogImage: url }))}
              onNotify={showToast}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">
                Open Graph Title
              </label>
              <input
                type="text"
                value={form.ogTitle}
                onChange={(e) => setForm((f) => ({ ...f, ogTitle: e.target.value }))}
                className="w-full rounded-xl bg-white border border-gray-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">
                Open Graph Description
              </label>
              <input
                type="text"
                value={form.ogDescription}
                onChange={(e) =>
                  setForm((f) => ({ ...f, ogDescription: e.target.value }))
                }
                className="w-full rounded-xl bg-white border border-gray-200 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">
              JSON-LD Schema Array (JSON)
            </label>
            <textarea
              rows={4}
              value={form.jsonLdRaw}
              onChange={(e) => setForm((f) => ({ ...f, jsonLdRaw: e.target.value }))}
              className="w-full rounded-xl bg-white border border-gray-200 px-3.5 py-2 text-xs font-mono"
            />
          </div>
        </div>

        <InlineFaqEditor
          faqs={form.faqs}
          onChange={(nextFaqs) => setForm((f) => ({ ...f, faqs: nextFaqs }))}
          heading="Page FAQs"
        />

        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#f99a08] hover:bg-[#e08900] disabled:opacity-60 text-black font-bold px-6 py-3 rounded-full cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : form.isNew ? "Create Page" : "Save Page & SEO"}
        </button>
      </form>
    </div>
  );
}
