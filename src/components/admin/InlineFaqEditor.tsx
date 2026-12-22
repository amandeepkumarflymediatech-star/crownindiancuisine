"use client";

import { useState } from "react";
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Edit3,
  HelpCircle,
  Check,
  X,
} from "lucide-react";
import { AdminPagination } from "./AdminPagination";
import type { PageFaq } from "@/lib/data";

export function InlineFaqEditor({
  faqs,
  onChange,
  heading = "Section FAQs (Auto-syncs FAQPage JSON-LD)",
}: {
  faqs: PageFaq[];
  onChange: (nextFaqs: PageFaq[]) => void;
  heading?: string;
}) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const PER_PAGE = 5;

  const safePage = Math.min(page, Math.max(1, Math.ceil(faqs.length / PER_PAGE)));
  const offset = (safePage - 1) * PER_PAGE;
  const paginated = faqs.slice(offset, offset + PER_PAGE);

  function handleAddOrUpdate() {
    const q = question.trim();
    const a = answer.trim();
    if (!q || !a) return;

    const item: PageFaq = {
      question: q,
      answer: a.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
      answerHtml: a.startsWith("<") ? a : `<p>${a}</p>`,
    };

    const next = [...faqs];
    if (editingIdx !== null && next[editingIdx]) {
      next[editingIdx] = item;
    } else {
      next.push(item);
    }
    onChange(next);
    setEditingIdx(null);
    setQuestion("");
    setAnswer("");
  }

  function handleMove(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= faqs.length) return;
    const next = [...faqs];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChange(next);
  }

  function handleDelete(idx: number) {
    const next = faqs.filter((_, i) => i !== idx);
    onChange(next);
    if (editingIdx === idx) {
      setEditingIdx(null);
      setQuestion("");
      setAnswer("");
    }
  }

  return (
    <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold text-base text-[#141b38] flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-[#f99a08]" />
          {heading} ({faqs.length})
        </h3>
      </div>

      {/* Add / Edit FAQ Inputs */}
      <div className="bg-white border border-gray-200 rounded-xl p-3.5 space-y-2.5">
        <input
          type="text"
          placeholder="FAQ Question (e.g. What are your opening hours?)"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:border-[#f99a08]"
        />
        <textarea
          rows={2}
          placeholder="FAQ Answer (plain text or HTML)..."
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:border-[#f99a08]"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleAddOrUpdate}
            disabled={!question.trim() || !answer.trim()}
            className="inline-flex items-center gap-1.5 bg-[#141b38] hover:bg-[#1f2954] disabled:opacity-40 text-white text-xs font-bold px-3.5 py-2 rounded-full cursor-pointer"
          >
            {editingIdx !== null ? (
              <>
                <Check className="w-3.5 h-3.5" /> Update FAQ Item
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" /> Add FAQ Item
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
              className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-gray-200 text-xs font-semibold text-gray-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Cancel
            </button>
          )}
        </div>
      </div>

      {/* Paginated FAQ Items */}
      {faqs.length > 0 && (
        <div className="divide-y divide-gray-200 bg-white border border-gray-200 rounded-xl px-3.5">
          {paginated.map((faq, localIdx) => {
            const realIdx = offset + localIdx;
            return (
              <div key={realIdx} className="py-3 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-[#141b38]">
                    {realIdx + 1}. {faq.question}
                  </p>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      title="Move Up"
                      disabled={realIdx === 0}
                      onClick={() => handleMove(realIdx, -1)}
                      className="p-1 rounded border border-gray-200 text-gray-600 disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      title="Move Down"
                      disabled={realIdx === faqs.length - 1}
                      onClick={() => handleMove(realIdx, 1)}
                      className="p-1 rounded border border-gray-200 text-gray-600 disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      title="Edit FAQ"
                      onClick={() => {
                        setEditingIdx(realIdx);
                        setQuestion(faq.question);
                        setAnswer(faq.answerHtml || faq.answer);
                      }}
                      className="p-1 rounded border border-gray-200 text-[#d98200] cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      title="Delete FAQ"
                      onClick={() => handleDelete(realIdx)}
                      className="p-1 rounded border border-gray-200 text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-gray-600 line-clamp-2">{faq.answer}</p>
              </div>
            );
          })}
        </div>
      )}

      <AdminPagination
        page={safePage}
        totalItems={faqs.length}
        perPage={PER_PAGE}
        onPageChange={setPage}
      />
    </div>
  );
}
