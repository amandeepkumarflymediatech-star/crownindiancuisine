"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Save,
  Trash2,
  ArrowUp,
  ArrowDown,
  HelpCircle,
  ExternalLink,
  Search,
  Edit3,
} from "lucide-react";
import { AdminPagination } from "./AdminPagination";
import type { PageFaq } from "@/lib/data";

export interface PageFaqGroup {
  id: number;
  slug: string;
  route: string;
  wpTitle: string;
  faqs: PageFaq[];
}

export function FaqsManagerPanel({
  pageFaqGroups,
  onReload,
  showToast,
}: {
  pageFaqGroups: PageFaqGroup[];
  onReload: () => Promise<void>;
  showToast: (type: "ok" | "err", text: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [pageListNum, setPageListNum] = useState(1);
  const [faqPageNum, setFaqPageNum] = useState(1);
  const [selectedSlug, setSelectedSlug] = useState<string>(
    pageFaqGroups.find((p) => p.faqs.length > 0)?.slug ||
      pageFaqGroups[0]?.slug ||
      "home"
  );

  // Local working FAQs for selected page
  const selectedGroup = pageFaqGroups.find((p) => p.slug === selectedSlug);
  const [draftFaqs, setDraftFaqs] = useState<PageFaq[]>(selectedGroup?.faqs || []);
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [saving, setSaving] = useState(false);

  const PAGES_PER_PAGE = 8;
  const FAQS_PER_PAGE = 6;

  const filteredPages = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pageFaqGroups;
    return pageFaqGroups.filter(
      (p) =>
        p.wpTitle.toLowerCase().includes(q) || p.route.toLowerCase().includes(q)
    );
  }, [pageFaqGroups, search]);

  const safePageListNum = Math.min(
    pageListNum,
    Math.max(1, Math.ceil(filteredPages.length / PAGES_PER_PAGE))
  );
  const paginatedPages = filteredPages.slice(
    (safePageListNum - 1) * PAGES_PER_PAGE,
    safePageListNum * PAGES_PER_PAGE
  );

  const safeFaqPageNum = Math.min(
    faqPageNum,
    Math.max(1, Math.ceil(draftFaqs.length / FAQS_PER_PAGE))
  );
  const faqOffset = (safeFaqPageNum - 1) * FAQS_PER_PAGE;
  const paginatedFaqs = draftFaqs.slice(faqOffset, faqOffset + FAQS_PER_PAGE);

  function selectPage(group: PageFaqGroup) {
    setSelectedSlug(group.slug);
    setDraftFaqs(group.faqs || []);
    setEditingIdx(null);
    setQuestion("");
    setAnswer("");
    setFaqPageNum(1);
  }

  async function persistFaqs(nextFaqs: PageFaq[], successMsg: string) {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/faqs/", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: selectedSlug, faqs: nextFaqs }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Failed to save FAQs.");
        return;
      }
      setDraftFaqs(nextFaqs);
      showToast("ok", successMsg);
      await onReload();
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveItem(e: React.FormEvent) {
    e.preventDefault();
    const q = question.trim();
    const a = answer.trim();
    if (!q || !a) return;

    const item: PageFaq = {
      question: q,
      answer: a.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
      answerHtml: a.startsWith("<") ? a : `<p>${a}</p>`,
    };

    const next = [...draftFaqs];
    if (editingIdx !== null && next[editingIdx]) {
      next[editingIdx] = item;
    } else {
      next.push(item);
    }

    await persistFaqs(
      next,
      editingIdx !== null ? "Updated FAQ & synced FAQPage JSON-LD!" : "Added new FAQ & synced FAQPage JSON-LD!"
    );
    setEditingIdx(null);
    setQuestion("");
    setAnswer("");
  }

  async function handleDelete(idx: number) {
    if (!confirm("Delete this FAQ?")) return;
    const next = draftFaqs.filter((_, i) => i !== idx);
    await persistFaqs(next, "Deleted FAQ & updated FAQPage JSON-LD.");
    if (editingIdx === idx) {
      setEditingIdx(null);
      setQuestion("");
      setAnswer("");
    }
  }

  async function handleMove(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= draftFaqs.length) return;
    const next = [...draftFaqs];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    await persistFaqs(next, "Reordered FAQs.");
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Page Selector */}
      <div className="lg:col-span-4 bg-white border border-gray-200 rounded-2xl p-4 space-y-3">
        <h2 className="font-bold text-[#141b38] flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-[#f99a08]" /> Select Page for FAQs
        </h2>

        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            placeholder="Filter pages..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPageListNum(1);
            }}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:border-[#f99a08]"
          />
        </div>

        <div className="divide-y divide-gray-100">
          {paginatedPages.map((p) => (
            <button
              key={p.slug}
              type="button"
              onClick={() => selectPage(p)}
              className={`w-full text-left py-2.5 px-3 rounded-lg transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                selectedSlug === p.slug
                  ? "bg-amber-50 border border-amber-200"
                  : "hover:bg-gray-50"
              }`}
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#141b38] truncate">
                  {p.wpTitle}
                </p>
                <p className="text-xs text-gray-500 font-mono truncate">{p.route}</p>
              </div>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 shrink-0">
                {p.faqs.length}
              </span>
            </button>
          ))}
        </div>

        <AdminPagination
          page={safePageListNum}
          totalItems={filteredPages.length}
          perPage={PAGES_PER_PAGE}
          onPageChange={setPageListNum}
        />
      </div>

      {/* Right: FAQ CRUD */}
      <div className="lg:col-span-8 space-y-6">
        {/* Create / Edit FAQ Form */}
        <form
          onSubmit={handleSaveItem}
          className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
            <div>
              <h2 className="text-xl font-bold text-[#141b38]">
                {editingIdx !== null
                  ? `Edit FAQ #${editingIdx + 1}`
                  : `Add FAQ to ${selectedGroup?.wpTitle || selectedSlug}`}
              </h2>
              <p className="text-xs text-gray-500">
                Automatically updates page FAQs and <code>FAQPage</code> JSON-LD schema.
              </p>
            </div>
            {selectedGroup && (
              <Link
                href={selectedGroup.route}
                target="_blank"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#d98200] hover:underline"
              >
                View Live <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">
              Question *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Do you offer gluten-free and vegan Indian dishes?"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#f99a08]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">
              Answer * (plain text or HTML)
            </label>
            <textarea
              rows={4}
              required
              placeholder="Enter clear answer..."
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#f99a08]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 bg-[#f99a08] hover:bg-[#e08900] disabled:opacity-60 text-black font-bold px-5 py-2.5 rounded-full text-sm cursor-pointer"
            >
              {editingIdx !== null ? (
                <>
                  <Save className="w-4 h-4" /> Update FAQ
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" /> Add FAQ
                </>
              )}
            </button>
            {editingIdx !== null && (
              <button
                type="button"
                onClick={() => {
                  setEditingIdx(null);
                  setQuestion("");
                  setAnswer("");
                }}
                className="px-4 py-2.5 rounded-full border border-gray-200 text-xs font-bold text-gray-700 cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>

        {/* Existing FAQs List */}
        <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-6 space-y-4">
          <h3 className="font-bold text-lg text-[#141b38]">
            FAQs on {selectedGroup?.wpTitle} ({draftFaqs.length})
          </h3>

          {draftFaqs.length === 0 ? (
            <p className="text-sm text-gray-500 py-8 text-center">
              No FAQs on this page yet. Add your first FAQ above.
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {paginatedFaqs.map((faq, localIdx) => {
                const realIdx = faqOffset + localIdx;
                return (
                  <div key={realIdx} className="py-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-bold text-sm text-[#141b38]">
                        {realIdx + 1}. {faq.question}
                      </p>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          title="Move Up"
                          disabled={realIdx === 0 || saving}
                          onClick={() => handleMove(realIdx, -1)}
                          className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:border-[#f99a08] disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Move Down"
                          disabled={realIdx === draftFaqs.length - 1 || saving}
                          onClick={() => handleMove(realIdx, 1)}
                          className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:border-[#f99a08] disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Edit FAQ"
                          onClick={() => {
                            setEditingIdx(realIdx);
                            setQuestion(faq.question);
                            setAnswer(faq.answerHtml || faq.answer);
                          }}
                          className="p-1.5 rounded-lg border border-gray-200 text-[#d98200] hover:border-[#f99a08] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Delete FAQ"
                          disabled={saving}
                          onClick={() => handleDelete(realIdx)}
                          className="p-1.5 rounded-lg border border-gray-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <AdminPagination
            page={safeFaqPageNum}
            totalItems={draftFaqs.length}
            perPage={FAQS_PER_PAGE}
            onPageChange={setFaqPageNum}
          />
        </div>
      </div>
    </div>
  );
}
