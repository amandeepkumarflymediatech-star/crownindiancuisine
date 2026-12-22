"use client";

import { useState } from "react";
import { Save, Settings } from "lucide-react";
import type { SiteConfig } from "@/lib/site";

export function SettingsPanel({
  initialConfig,
  onSave,
}: {
  initialConfig: SiteConfig;
  onSave: (config: SiteConfig) => Promise<void>;
}) {
  const [cfg, setCfg] = useState<SiteConfig>(initialConfig);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(cfg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-6 space-y-6"
    >
      <div className="border-b border-gray-100 pb-4">
        <h2 className="text-xl font-bold text-[#141b38] flex items-center gap-2">
          <Settings className="w-5 h-5 text-[#f99a08]" />
          Dynamic Restaurant &amp; Site Settings
        </h2>
        <p className="text-sm text-gray-600 mt-1">
          Update business contact details, online ordering link, promo banner popup, and
          analytics IDs stored in MySQL.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-gray-600 mb-1">
            Restaurant Name
          </label>
          <input
            type="text"
            value={cfg.name}
            onChange={(e) => setCfg({ ...cfg, name: e.target.value })}
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 mb-1">
            Order Online URL
          </label>
          <input
            type="url"
            value={cfg.orderOnlineUrl}
            onChange={(e) => setCfg({ ...cfg, orderOnlineUrl: e.target.value })}
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 mb-1">
            Phone (Dialable)
          </label>
          <input
            type="text"
            value={cfg.phone}
            onChange={(e) => setCfg({ ...cfg, phone: e.target.value })}
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 mb-1">
            Phone (Display)
          </label>
          <input
            type="text"
            value={cfg.phoneDisplay}
            onChange={(e) => setCfg({ ...cfg, phoneDisplay: e.target.value })}
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 mb-1">Email</label>
          <input
            type="email"
            value={cfg.email}
            onChange={(e) => setCfg({ ...cfg, email: e.target.value })}
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 mb-1">Address</label>
          <input
            type="text"
            value={cfg.address}
            onChange={(e) => setCfg({ ...cfg, address: e.target.value })}
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm"
          />
        </div>
      </div>

      <div className="bg-[#fffaf2] border border-amber-200 rounded-2xl p-4 space-y-3">
        <h3 className="font-bold text-sm text-[#141b38]">Promo Popup Modal</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            type="text"
            placeholder="Popup Title"
            value={cfg.promoPopup.title}
            onChange={(e) =>
              setCfg({ ...cfg, promoPopup: { ...cfg.promoPopup, title: e.target.value } })
            }
            className="w-full rounded-xl bg-white border border-gray-200 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="CTA Button Label"
            value={cfg.promoPopup.ctaLabel}
            onChange={(e) =>
              setCfg({
                ...cfg,
                promoPopup: { ...cfg.promoPopup, ctaLabel: e.target.value },
              })
            }
            className="w-full rounded-xl bg-white border border-gray-200 px-3 py-2 text-sm"
          />
        </div>
        <textarea
          rows={2}
          placeholder="Promo Highlight Message"
          value={cfg.promoPopup.highlight}
          onChange={(e) =>
            setCfg({
              ...cfg,
              promoPopup: { ...cfg.promoPopup, highlight: e.target.value },
            })
          }
          className="w-full rounded-xl bg-white border border-gray-200 px-3 py-2 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-gray-600 mb-1">
            Google Analytics 4 ID
          </label>
          <input
            type="text"
            value={cfg.analytics.ga4Ids[0] || ""}
            onChange={(e) =>
              setCfg({
                ...cfg,
                analytics: {
                  ...cfg.analytics,
                  ga4Ids: e.target.value ? [e.target.value] : [],
                },
              })
            }
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 mb-1">
            Google Tag Manager ID
          </label>
          <input
            type="text"
            value={cfg.analytics.gtmIds[0] || ""}
            onChange={(e) =>
              setCfg({
                ...cfg,
                analytics: {
                  ...cfg.analytics,
                  gtmIds: e.target.value ? [e.target.value] : [],
                },
              })
            }
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-mono"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#f99a08] hover:bg-[#e08900] disabled:opacity-60 text-black font-bold px-6 py-3 rounded-full cursor-pointer"
      >
        <Save className="w-4 h-4" />
        {saving ? "Saving Settings..." : "Save Site Settings"}
      </button>
    </form>
  );
}
