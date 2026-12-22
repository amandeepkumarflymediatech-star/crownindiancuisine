"use client";

import { useMemo, useState } from "react";
import { Save, FileCode2, ExternalLink, RotateCcw } from "lucide-react";
import { AdminPagination } from "./AdminPagination";

export interface SeoFilesState {
  robotsTxt: string;
  llmsMode: "auto" | "custom";
  llmsCustom: string;
  llmsExtraNotes: string;
}

export function SeoFilesPanel({
  initialConfig,
  defaultRobotsTxt,
  llmsPreview,
  onSave,
}: {
  initialConfig: SeoFilesState;
  defaultRobotsTxt: string;
  llmsPreview: string;
  onSave: (cfg: SeoFilesState) => Promise<void>;
}) {
  const [form, setForm] = useState<SeoFilesState>(initialConfig);
  const [saving, setSaving] = useState(false);
  const [previewPage, setPreviewPage] = useState(1);
  const PREVIEW_LINES = 18;

  const previewLines = useMemo(() => llmsPreview.split("\n"), [llmsPreview]);
  const safePreviewPage = Math.min(
    previewPage,
    Math.max(1, Math.ceil(previewLines.length / PREVIEW_LINES))
  );
  const paginatedPreview = previewLines
    .slice((safePreviewPage - 1) * PREVIEW_LINES, safePreviewPage * PREVIEW_LINES)
    .join("\n");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-6 space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-[#141b38] flex items-center gap-2">
            <FileCode2 className="w-5 h-5 text-[#f99a08]" />
            Dynamic Crawl &amp; AI Files (sitemap.xml, robots.txt, llms.txt)
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            <code>/sitemap.xml</code> is generated live from MySQL pages, blogs, categories,
            and tags. Customize <code>/robots.txt</code> and <code>/llms.txt</code> (also
            served at <code>/llms.text</code>) below.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { label: "sitemap.xml", href: "/sitemap.xml" },
            { label: "robots.txt", href: "/robots.txt" },
            { label: "llms.txt", href: "/llms.txt" },
            { label: "llms.text", href: "/llms.text" },
          ].map((l) => (
            <a
              key={l.href}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold bg-gray-100 hover:bg-[#f99a08] hover:text-black px-3 py-1.5 rounded-full transition-colors"
            >
              {l.label} <ExternalLink className="w-3 h-3" />
            </a>
          ))}
        </div>
      </div>

      {/* robots.txt */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label className="text-sm font-bold text-[#141b38]">
            robots.txt Content
          </label>
          <button
            type="button"
            onClick={() => setForm((f) => ({ ...f, robotsTxt: defaultRobotsTxt }))}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#d98200] hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset to Default
          </button>
        </div>
        <textarea
          rows={7}
          value={form.robotsTxt}
          onChange={(e) => setForm((f) => ({ ...f, robotsTxt: e.target.value }))}
          className="w-full rounded-xl border border-gray-300 bg-[#0f1117] text-emerald-300 p-4 text-xs font-mono focus:outline-none focus:border-[#f99a08]"
        />
      </div>

      {/* llms.txt */}
      <div className="space-y-4 pt-2 border-t border-gray-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#141b38]">
              llms.txt / llms.text Generation Mode
            </h3>
            <p className="text-xs text-gray-500">
              Auto mode dynamically lists your business info, pages, menu deals/categories,
              and latest blog posts from MySQL.
            </p>
          </div>
          <div className="flex gap-2">
            {(["auto", "custom"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setForm((f) => ({ ...f, llmsMode: mode }))}
                className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize cursor-pointer ${
                  form.llmsMode === mode
                    ? "bg-[#141b38] text-white"
                    : "bg-gray-100 text-gray-700"
                }`}
              >
                {mode === "auto" ? "Auto-Generated" : "Full Custom"}
              </button>
            ))}
          </div>
        </div>

        {form.llmsMode === "auto" ? (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-600">
                Additional Notes Appended to Auto llms.txt (optional)
              </label>
              <textarea
                rows={10}
                value={form.llmsExtraNotes}
                onChange={(e) =>
                  setForm((f) => ({ ...f, llmsExtraNotes: e.target.value }))
                }
                placeholder="- Halal / Vegan / Gluten-free notes, parking info, or AI assistant instructions..."
                className="w-full rounded-xl border border-gray-200 p-3.5 text-xs font-mono focus:outline-none focus:border-[#f99a08]"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-600">
                Live Auto-Generated Preview (/llms.txt)
              </label>
              <pre className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3.5 text-[11px] font-mono text-gray-700 whitespace-pre-wrap break-words">
                {paginatedPreview}
              </pre>
              <AdminPagination
                page={safePreviewPage}
                totalItems={previewLines.length}
                perPage={PREVIEW_LINES}
                onPageChange={setPreviewPage}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-gray-600">
                Custom llms.txt Markdown Content
              </label>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, llmsCustom: llmsPreview }))}
                className="text-xs font-semibold text-[#d98200] hover:underline cursor-pointer"
              >
                Copy Auto Preview as Starting Point
              </button>
            </div>
            <textarea
              rows={14}
              value={form.llmsCustom}
              onChange={(e) =>
                setForm((f) => ({ ...f, llmsCustom: e.target.value }))
              }
              className="w-full rounded-xl border border-gray-300 bg-[#0f1117] text-amber-200 p-4 text-xs font-mono focus:outline-none focus:border-[#f99a08]"
            />
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={saving}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#f99a08] hover:bg-[#e08900] disabled:opacity-60 text-black font-bold px-6 py-3 rounded-full cursor-pointer"
      >
        <Save className="w-4 h-4" />
        {saving ? "Saving..." : "Save robots.txt & llms.txt"}
      </button>
    </form>
  );
}
