"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Layers,
  FileText,
  HelpCircle,
  UtensilsCrossed,
  FileCode2,
  Code2,
  Settings,
  Inbox,
  Menu,
  X,
  LogOut,
  ExternalLink,
  Database,
  PanelLeftClose,
  PanelLeftOpen,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { AdminPagination } from "./AdminPagination";
import type { AdminTabId, DbStatus, PageListItem } from "./types";

interface NavItem {
  id: AdminTabId;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: string | number;
}

export function AdminShell({
  activeTab,
  onSelectTab,
  dbStatus,
  pages,
  onQuickOpenPage,
  counts,
  toast,
  onLogout,
  children,
}: {
  activeTab: AdminTabId;
  onSelectTab: (tab: AdminTabId) => void;
  dbStatus: DbStatus | null;
  pages: PageListItem[];
  onQuickOpenPage: (slug: string) => void;
  counts: { pages: number; posts: number; faqs: number; inquiries: number; menuItems: number };
  toast: { type: "ok" | "err"; text: string } | null;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [sidebarPage, setSidebarPage] = useState(1);
  const [pagesExpanded, setPagesExpanded] = useState(false);

  const SIDEBAR_PER_PAGE = 5;
  const sidebarPages = pages.slice(
    (sidebarPage - 1) * SIDEBAR_PER_PAGE,
    sidebarPage * SIDEBAR_PER_PAGE
  );

  const navItems: NavItem[] = [
    { id: "overview", label: "Dashboard", icon: LayoutDashboard },
    { id: "pages", label: "Dynamic Page SEO", icon: Layers, badge: counts.pages },
    { id: "blogs", label: "Blogs & Articles", icon: FileText, badge: counts.posts },
    { id: "faqs", label: "Dynamic FAQs", icon: HelpCircle, badge: counts.faqs },
    { id: "menu", label: "Menu & Deals", icon: UtensilsCrossed, badge: counts.menuItems },
    { id: "seo-files", label: "Sitemap, Robots & LLMs", icon: FileCode2 },
    { id: "scripts", label: "Header & Footer Scripts", icon: Code2 },
    { id: "settings", label: "Site Settings", icon: Settings },
    { id: "inquiries", label: "Bookings & Inquiries", icon: Inbox, badge: counts.inquiries },
  ];

  const activeLabel = navItems.find((n) => n.id === activeTab)?.label || "Dashboard";

  const sidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-[#0c0d10] text-gray-200 select-none">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
        <Link
          href="/"
          className="flex items-center gap-2.5 min-w-0"
          title="Visit Live Website"
        >
          <img
            src="/media/wp-content/uploads/2023/11/logonrew-1.png"
            alt="Crown Indian Cuisine"
            className="h-9 w-auto object-contain shrink-0"
          />
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#f99a08] truncate">Crown CMS</p>
              <p className="text-[11px] text-gray-400 truncate">Admin Panel</p>
            </div>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            aria-label="Close sidebar"
            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {/* Main Navigation */}
      <div className="flex-1 px-3 py-4 space-y-5">
        <nav className="space-y-1">
          {(!collapsed || isMobile) && (
            <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-gray-500">
              Management
            </p>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={collapsed && !isMobile ? item.label : undefined}
                onClick={() => {
                  onSelectTab(item.id);
                  if (isMobile) setMobileDrawerOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[#f99a08] text-black font-bold shadow-sm"
                    : "text-gray-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  {(!collapsed || isMobile) && (
                    <span className="truncate">{item.label}</span>
                  )}
                </span>
                {(!collapsed || isMobile) && item.badge !== undefined && (
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      active
                        ? "bg-black/15 text-black"
                        : "bg-white/10 text-gray-300"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* All Pages Quick Jump in Sidebar (Collapsible + Paginated, No Scroll) */}
        {(!collapsed || isMobile) && pages.length > 0 && (
          <div className="space-y-1.5 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => setPagesExpanded((v) => !v)}
              aria-expanded={pagesExpanded}
              className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest text-gray-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              <span>All Site Pages ({pages.length})</span>
              {pagesExpanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </button>
            {pagesExpanded && (
              <>
                <div className="space-y-0.5">
                  {sidebarPages.map((p) => (
                    <button
                      key={p.slug}
                      type="button"
                      onClick={() => {
                        onQuickOpenPage(p.slug);
                        if (isMobile) setMobileDrawerOpen(false);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer text-left"
                    >
                      <span className="truncate">{p.wpTitle}</span>
                      <span className="text-[10px] text-gray-600 font-mono shrink-0">
                        {p.route}
                      </span>
                    </button>
                  ))}
                </div>
                <AdminPagination
                  page={sidebarPage}
                  totalItems={pages.length}
                  perPage={SIDEBAR_PER_PAGE}
                  onPageChange={setSidebarPage}
                  compact
                  dark
                />
              </>
            )}
          </div>
        )}
      </div>

      {/* Footer / Logout */}
      <div className="p-3 border-t border-white/10 space-y-2 shrink-0">
        <Link
          href="/"
          target="_blank"
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-gray-200 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5 text-[#f99a08]" />
          {(!collapsed || isMobile) && <span>View Live Site</span>}
        </Link>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-xs font-semibold text-red-300 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          {(!collapsed || isMobile) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f4f5f7] text-gray-900 overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 bg-[#0c0d10] border-r border-black/10 transition-all duration-200 ${
          collapsed ? "w-20" : "w-72"
        }`}
      >
        <div className="lg:sticky lg:top-0 lg:min-h-screen flex flex-col">
          {sidebarContent(false)}
        </div>
      </aside>

      {/* Mobile & Tablet Slide-Over Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {sidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-gray-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-[#141b38] truncate">
                {activeLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 sm:px-3 py-1.5 rounded-full border ${
                dbStatus?.connected
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-800 border-amber-200"
              }`}
            >
              <Database className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {dbStatus?.connected
                  ? "MySQL Connected"
                  : dbStatus?.configured
                  ? "MySQL Error (JSON Fallback)"
                  : "Local JSON Store"}
              </span>
              <span className="sm:hidden">
                {dbStatus?.connected ? "MySQL" : "JSON"}
              </span>
            </div>
          </div>
        </header>

        {/* Global Toast */}
        {toast && (
          <div className="px-4 sm:px-6 pt-4">
            <div
              className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium border shadow-sm ${
                toast.type === "ok"
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : "bg-red-50 text-red-800 border-red-200"
              }`}
            >
              {toast.type === "ok" ? (
                <CheckCircle2 className="w-5 h-5 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 shrink-0" />
              )}
              <span>{toast.text}</span>
            </div>
          </div>
        )}

        {/* Active Panel */}
        <div className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
