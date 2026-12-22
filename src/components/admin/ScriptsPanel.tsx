"use client";

import { useState } from "react";
import { Save, Code2 } from "lucide-react";

export function ScriptsPanel({
  initialHeader,
  initialFooter,
  onSave,
}: {
  initialHeader: string;
  initialFooter: string;
  onSave: (headerScripts: string, footerScripts: string) => Promise<void>;
}) {
  const [headerScripts, setHeaderScripts] = useState(initialHeader);
  const [footerScripts, setFooterScripts] = useState(initialFooter);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(headerScripts, footerScripts);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-[#141b38] flex items-center gap-2">
            <Code2 className="w-5 h-5 text-[#f99a08]" />
            Global Header &amp; Footer Scripts
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Paste Google Analytics, Tag Manager, Meta Pixels, verification meta tags, or chat
            widgets. Stored in MySQL and injected across every public page.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="block text-sm font-bold text-[#141b38]">
            Global Header Scripts (inside{" "}
            <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">&lt;head&gt;</code>)
          </label>
          <textarea
            rows={12}
            value={headerScripts}
            onChange={(e) => setHeaderScripts(e.target.value)}
            placeholder={'<!-- Paste <script>, <meta>, <link>, or <style> tags -->\n<script>\n  console.log("Header loaded");\n</script>'}
            className="w-full rounded-xl border border-gray-300 bg-[#0f1117] text-emerald-300 p-4 text-xs font-mono focus:outline-none focus:border-[#f99a08]"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-bold text-[#141b38]">
            Global Footer Scripts (before{" "}
            <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">&lt;/body&gt;</code>)
          </label>
          <textarea
            rows={12}
            value={footerScripts}
            onChange={(e) => setFooterScripts(e.target.value)}
            placeholder={'<!-- Paste chat widgets, <script src="...">, or <noscript> tags -->'}
            className="w-full rounded-xl border border-gray-300 bg-[#0f1117] text-amber-200 p-4 text-xs font-mono focus:outline-none focus:border-[#f99a08]"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#f99a08] hover:bg-[#e08900] disabled:opacity-60 text-black font-bold px-6 py-3 rounded-full cursor-pointer"
      >
        <Save className="w-4 h-4" />
        {saving ? "Saving Scripts..." : "Save Global Scripts"}
      </button>
    </form>
  );
}
