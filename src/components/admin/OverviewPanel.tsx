"use client";

import { useState } from "react";
import {
  Layers,
  FileText,
  UtensilsCrossed,
  Inbox,
  Code2,
  Settings,
  ArrowRight,
  Database,
} from "lucide-react";
import { AdminPagination } from "./AdminPagination";
import type { AdminTabId, DbStatus, InquiryItem } from "./types";

export function OverviewPanel({
  dbStatus,
  counts,
  recentInquiries,
  onNavigate,
}: {
  dbStatus: DbStatus | null;
  counts: { pages: number; posts: number; inquiries: number; menuItems: number };
  recentInquiries: InquiryItem[];
  onNavigate: (tab: AdminTabId) => void;
}) {
  const [inqPage, setInqPage] = useState(1);
  const INQ_PER_PAGE = 5;
  const paginatedRecent = recentInquiries.slice(
    (inqPage - 1) * INQ_PER_PAGE,
    inqPage * INQ_PER_PAGE
  );
  const stats = [
    {
      label: "Website Pages",
      value: counts.pages,
      tab: "pages" as AdminTabId,
      icon: Layers,
      accent: "bg-amber-50 text-[#d98200] border-amber-200",
    },
    {
      label: "Blog Posts",
      value: counts.posts,
      tab: "blogs" as AdminTabId,
      icon: FileText,
      accent: "bg-blue-50 text-blue-700 border-blue-200",
    },
    {
      label: "Menu Dishes",
      value: counts.menuItems,
      tab: "menu" as AdminTabId,
      icon: UtensilsCrossed,
      accent: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      label: "Bookings & Inquiries",
      value: counts.inquiries,
      tab: "inquiries" as AdminTabId,
      icon: Inbox,
      accent: "bg-purple-50 text-purple-700 border-purple-200",
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Grid — 1 col mobile, 2 cols tablet, 4 cols desktop */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <button
              key={s.label}
              type="button"
              onClick={() => onNavigate(s.tab)}
              className="bg-white border border-gray-200 rounded-2xl p-5 text-left hover:border-[#f99a08] hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <div className={`p-2.5 rounded-xl border ${s.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-[#f99a08] transition-colors" />
              </div>
              <p className="text-3xl font-extrabold text-[#141b38] mt-4">
                {s.value}
              </p>
              <p className="text-sm text-gray-500 mt-0.5">{s.label}</p>
            </button>
          );
        })}
      </div>

      {/* Environment & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-[#f99a08]" />
            <h2 className="text-lg font-bold text-[#141b38]">
              Database &amp; Dynamic Mode
            </h2>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between py-2 border-b border-gray-100">
              <span className="text-gray-600">MySQL Connection</span>
              <span
                className={`font-bold ${
                  dbStatus?.connected ? "text-emerald-600" : "text-amber-600"
                }`}
              >
                {dbStatus?.connected ? "Connected" : "Not Connected"}
              </span>
            </div>
            {dbStatus?.target && (
              <div className="flex items-center justify-between py-2 border-b border-gray-100 gap-3">
                <span className="text-gray-600 shrink-0">Database Target</span>
                <span className="font-mono text-xs text-gray-700 truncate">
                  {dbStatus.target.host}:{dbStatus.target.port}/{dbStatus.target.database}
                  {dbStatus.target.ssl ? " (SSL)" : ""}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between py-2 border-b border-gray-100">
              <span className="text-gray-600">Live MySQL Content</span>
              <span
                className={`font-bold ${
                  dbStatus?.useMysqlContent ? "text-emerald-600" : "text-gray-500"
                }`}
              >
                {dbStatus?.useMysqlContent ? "Enabled (USE_MYSQL_CONTENT=true)" : "Static JSON Fallback"}
              </span>
            </div>
            {dbStatus?.storage && (
              <div className="flex items-center justify-between py-2 border-b border-gray-100 gap-3">
                <span className="text-gray-600 shrink-0">Media Storage</span>
                <span
                  className={`font-bold text-xs uppercase ${
                    dbStatus.storage.configured ? "text-emerald-600" : "text-amber-600"
                  }`}
                  title={dbStatus.storage.target}
                >
                  {dbStatus.storage.driver}
                  {!dbStatus.storage.configured ? " (incomplete)" : ""}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between py-2">
              <span className="text-gray-600">DB Seeded Records</span>
              <span className="font-mono text-xs text-gray-700">
                {dbStatus?.counts
                  ? `${dbStatus.counts.pages}p / ${dbStatus.counts.posts}b / ${dbStatus.counts.menuItems ?? 0}m`
                  : "—"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onNavigate("scripts")}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0d0d0d] text-white text-xs font-bold hover:bg-black cursor-pointer"
            >
              <Code2 className="w-4 h-4 text-[#f99a08]" /> Header/Footer Scripts
            </button>
            <button
              type="button"
              onClick={() => onNavigate("settings")}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-[#141b38] text-xs font-bold hover:border-[#f99a08] cursor-pointer"
            >
              <Settings className="w-4 h-4 text-[#f99a08]" /> Site Settings
            </button>
          </div>
        </div>

        {/* Recent Bookings & Inquiries */}
        <div className="lg:col-span-7 bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#141b38]">
              Recent Bookings &amp; Inquiries
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("inquiries")}
              className="text-xs font-bold text-[#d98200] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          {recentInquiries.length === 0 ? (
            <p className="text-sm text-gray-500 py-8 text-center">
              No inquiries recorded in MySQL yet.
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {paginatedRecent.map((inq) => (
                <div
                  key={inq.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                        {inq.variant}
                      </span>
                      <p className="font-bold text-sm text-[#141b38] truncate">
                        {inq.name}
                      </p>
                    </div>
                    <p className="text-xs text-gray-500 truncate mt-0.5">
                      {inq.email} • {inq.phone}
                    </p>
                  </div>
                  <div className="text-xs text-gray-500 sm:text-right shrink-0">
                    <span className="font-semibold capitalize text-gray-700">
                      {inq.status}
                    </span>
                    <p>{new Date(inq.created_at).toLocaleDateString("en-AU")}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <AdminPagination
            page={inqPage}
            totalItems={recentInquiries.length}
            perPage={INQ_PER_PAGE}
            onPageChange={setInqPage}
          />
        </div>
      </div>
    </div>
  );
}
