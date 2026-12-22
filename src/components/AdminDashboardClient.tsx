"use client";

import { useCallback, useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { AdminShell } from "./admin/AdminShell";
import { OverviewPanel } from "./admin/OverviewPanel";
import { PagesManagerPanel } from "./admin/PagesManagerPanel";
import { BlogsManagerPanel } from "./admin/BlogsManagerPanel";
import { FaqsManagerPanel, type PageFaqGroup } from "./admin/FaqsManagerPanel";
import { MenuManagerPanel } from "./admin/MenuManagerPanel";
import { SeoFilesPanel, type SeoFilesState } from "./admin/SeoFilesPanel";
import { ScriptsPanel } from "./admin/ScriptsPanel";
import { SettingsPanel } from "./admin/SettingsPanel";
import { InquiriesPanel } from "./admin/InquiriesPanel";
import type {
  AdminMenuCategory,
  AdminMenuDeal,
  AdminMenuItem,
  AdminTabId,
  CategoryOption,
  DbStatus,
  InquiryItem,
  PageListItem,
  PostSummaryItem,
} from "./admin/types";
import type { SiteConfig } from "@/lib/site";

export function AdminDashboardClient() {
  const [authState, setAuthState] = useState<
    "loading" | "unconfigured" | "logged_out" | "logged_in"
  >("loading");
  const [dbStatus, setDbStatus] = useState<DbStatus | null>(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [activeTab, setActiveTab] = useState<AdminTabId>("overview");
  const [selectedPageSlug, setSelectedPageSlug] = useState<string | undefined>();
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const [pages, setPages] = useState<PageListItem[]>([]);
  const [posts, setPosts] = useState<PostSummaryItem[]>([]);
  const [pageFaqGroups, setPageFaqGroups] = useState<PageFaqGroup[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [menuDeals, setMenuDeals] = useState<AdminMenuDeal[]>([]);
  const [menuCats, setMenuCats] = useState<AdminMenuCategory[]>([]);
  const [menuItems, setMenuItems] = useState<AdminMenuItem[]>([]);
  const [scripts, setScripts] = useState({ headerScripts: "", footerScripts: "" });
  const [seoFiles, setSeoFiles] = useState<{
    config: SeoFilesState;
    defaultRobotsTxt: string;
    llmsPreview: string;
  } | null>(null);
  const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(null);
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);

  const showToast = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  }, []);

  const loadAllAdminData = useCallback(async () => {
    const [postsRes, pagesRes, faqsRes, menuRes, seoFilesRes, scriptsRes, settingsRes, inqRes] =
      await Promise.all([
        fetch("/api/admin/posts/"),
        fetch("/api/admin/pages/"),
        fetch("/api/admin/faqs/"),
        fetch("/api/admin/menu/"),
        fetch("/api/admin/seo-files/"),
        fetch("/api/admin/scripts/"),
        fetch("/api/admin/settings/"),
        fetch("/api/admin/inquiries/"),
      ]);

    if (postsRes.ok) {
      const d = await postsRes.json();
      setPosts(d.posts || []);
      setCategories(d.categories || []);
    }
    if (pagesRes.ok) {
      const d = await pagesRes.json();
      setPages(d.pages || []);
    }
    if (faqsRes.ok) {
      const d = await faqsRes.json();
      setPageFaqGroups(d.pages || []);
    }
    if (menuRes.ok) {
      const d = await menuRes.json();
      setMenuDeals(d.deals || []);
      setMenuCats(d.categories || []);
      setMenuItems(d.items || []);
    }
    if (seoFilesRes.ok) {
      const d = await seoFilesRes.json();
      setSeoFiles(d);
    }
    if (scriptsRes.ok) {
      const d = await scriptsRes.json();
      setScripts({
        headerScripts: d.headerScripts || "",
        footerScripts: d.footerScripts || "",
      });
    }
    if (settingsRes.ok) {
      const d = await settingsRes.json();
      setSiteConfig(d.config || null);
    }
    if (inqRes.ok) {
      const d = await inqRes.json();
      setInquiries(d.inquiries || []);
    }
  }, []);

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/login/");
      const data = await res.json();
      if (!data.configured) {
        setAuthState("unconfigured");
        return;
      }
      if (data.authenticated) {
        setAuthState("logged_in");
        setDbStatus(data.db || null);
        await loadAllAdminData();
      } else {
        setAuthState("logged_out");
      }
    } catch {
      setAuthState("logged_out");
    }
  }, [loadAllAdminData]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    const res = await fetch("/api/admin/login/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setLoginError(data.error || "Login failed");
      return;
    }
    setPassword("");
    await checkAuth();
  }

  async function handleLogout() {
    await fetch("/api/admin/login/", { method: "DELETE" });
    setAuthState("logged_out");
  }

  async function handleSaveSeoFiles(cfg: SeoFilesState) {
    const res = await fetch("/api/admin/seo-files/", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cfg),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast("err", d.error || "Failed to save SEO files");
    } else {
      setSeoFiles((prev) =>
        prev ? { ...prev, config: d.config, llmsPreview: d.llmsPreview } : prev
      );
      showToast("ok", "Saved robots.txt & llms.txt to MySQL!");
    }
  }

  async function handleSaveScripts(headerScripts: string, footerScripts: string) {
    const res = await fetch("/api/admin/scripts/", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ headerScripts, footerScripts }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast("err", d.error || "Failed to save scripts");
    } else {
      setScripts({ headerScripts, footerScripts });
      showToast("ok", "Global Header & Footer scripts saved to MySQL!");
    }
  }

  async function handleSaveSettings(config: SiteConfig) {
    const res = await fetch("/api/admin/settings/", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ config }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast("err", d.error || "Failed to save settings");
    } else {
      setSiteConfig(config);
      showToast("ok", "Site settings saved to MySQL!");
    }
  }

  async function handleInquiryStatus(
    id: number,
    status: "new" | "confirmed" | "archived"
  ) {
    const res = await fetch("/api/admin/inquiries/", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setInquiries((prev) => prev.map((x) => (x.id === id ? { ...x, status } : x)));
      showToast("ok", `Inquiry #${id} marked ${status}`);
    }
  }

  if (authState === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f5f7] text-gray-500 text-sm">
        Loading Crown CMS...
      </div>
    );
  }

  if (authState === "unconfigured") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#f4f5f7]">
        <div className="max-w-lg w-full p-8 bg-amber-50 border border-amber-200 rounded-2xl text-center space-y-3">
          <Lock className="w-10 h-10 text-[#d98200] mx-auto" />
          <h1 className="text-2xl font-bold text-[#141b38]">Admin Password Required</h1>
          <p className="text-sm text-gray-700">
            Set <code className="bg-white px-1.5 py-0.5 rounded border">ADMIN_PASSWORD</code>{" "}
            in <code className="bg-white px-1.5 py-0.5 rounded border">.env.local</code>{" "}
            and restart the server.
          </p>
        </div>
      </div>
    );
  }

  if (authState === "logged_out") {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-[#0c0d10]">
        <form
          onSubmit={handleLogin}
          className="max-w-md w-full bg-white border border-gray-200 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5"
        >
          <div className="text-center space-y-2">
            <img
              src="/media/wp-content/uploads/2023/11/logonrew-1.png"
              alt="Crown Indian Cuisine"
              className="h-14 mx-auto object-contain"
            />
            <h1 className="text-2xl font-bold text-[#141b38]">Crown Admin CMS</h1>
            <p className="text-sm text-gray-500">
              Sign in to manage pages, blogs, SEO, menu, global scripts, and bookings.
            </p>
          </div>

          <input
            type="password"
            required
            placeholder="Enter admin password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:border-[#f99a08]"
          />

          {loginError && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {loginError}
            </p>
          )}

          <button
            type="submit"
            className="w-full bg-[#f99a08] hover:bg-[#e08900] text-black font-bold py-3 rounded-full transition-colors cursor-pointer"
          >
            Sign In
          </button>
        </form>
      </div>
    );
  }

  return (
    <AdminShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      dbStatus={dbStatus}
      pages={pages}
      onQuickOpenPage={(slug) => {
        setSelectedPageSlug(slug);
        setActiveTab("pages");
      }}
      counts={{
        pages: pages.length,
        posts: posts.length,
        faqs: pageFaqGroups.reduce((acc, g) => acc + g.faqs.length, 0),
        inquiries: inquiries.length,
        menuItems: menuItems.length,
      }}
      toast={toast}
      onLogout={handleLogout}
    >
      {activeTab === "overview" && (
        <OverviewPanel
          dbStatus={dbStatus}
          counts={{
            pages: pages.length,
            posts: posts.length,
            inquiries: inquiries.length,
            menuItems: menuItems.length,
          }}
          recentInquiries={inquiries}
          onNavigate={setActiveTab}
        />
      )}

      {activeTab === "pages" && (
        <PagesManagerPanel
          pages={pages}
          initialSlug={selectedPageSlug}
          onSaved={loadAllAdminData}
          showToast={showToast}
        />
      )}

      {activeTab === "blogs" && (
        <BlogsManagerPanel
          posts={posts}
          categories={categories}
          onReload={loadAllAdminData}
          showToast={showToast}
        />
      )}

      {activeTab === "faqs" && (
        <FaqsManagerPanel
          pageFaqGroups={pageFaqGroups}
          onReload={loadAllAdminData}
          showToast={showToast}
        />
      )}

      {activeTab === "menu" && (
        <MenuManagerPanel
          deals={menuDeals}
          categories={menuCats}
          items={menuItems}
          onReload={loadAllAdminData}
          showToast={showToast}
        />
      )}

      {activeTab === "seo-files" && seoFiles && (
        <SeoFilesPanel
          initialConfig={seoFiles.config}
          defaultRobotsTxt={seoFiles.defaultRobotsTxt}
          llmsPreview={seoFiles.llmsPreview}
          onSave={handleSaveSeoFiles}
        />
      )}

      {activeTab === "scripts" && (
        <ScriptsPanel
          initialHeader={scripts.headerScripts}
          initialFooter={scripts.footerScripts}
          onSave={handleSaveScripts}
        />
      )}

      {activeTab === "settings" && siteConfig && (
        <SettingsPanel initialConfig={siteConfig} onSave={handleSaveSettings} />
      )}

      {activeTab === "inquiries" && (
        <InquiriesPanel
          inquiries={inquiries}
          onStatusChange={handleInquiryStatus}
        />
      )}
    </AdminShell>
  );
}
