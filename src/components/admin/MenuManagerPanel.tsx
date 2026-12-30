"use client";

import { useMemo, useState } from "react";
import { Plus, Save, Trash2, Upload, Search } from "lucide-react";
import { uploadAdminImage } from "@/lib/client-upload";
import { AdminPagination } from "./AdminPagination";
import type { AdminMenuCategory, AdminMenuDeal, AdminMenuItem } from "./types";

export function MenuManagerPanel({
  deals,
  categories,
  items,
  onReload,
  showToast,
}: {
  deals: AdminMenuDeal[];
  categories: AdminMenuCategory[];
  items: AdminMenuItem[];
  onReload: () => Promise<void>;
  showToast: (type: "ok" | "err", text: string) => void;
}) {
  const [subTab, setSubTab] = useState<"items" | "categories" | "deals">("items");
  const [search, setSearch] = useState("");
  const [itemPage, setItemPage] = useState(1);
  const [catPage, setCatPage] = useState(1);
  const [dealPage, setDealPage] = useState(1);
  const ITEMS_PER_PAGE = 8;
  const CATS_PER_PAGE = 8;
  const DEALS_PER_PAGE = 5;

  // Item form
  const [itemForm, setItemForm] = useState<{
    id?: number;
    categoryId: number;
    name: string;
    price: string;
    description: string;
    image: string;
    tags: string[];
  }>({
    categoryId: categories[0]?.id || 1,
    name: "",
    price: "",
    description: "",
    image: "",
    tags: [],
  });

  // Category form
  const [catName, setCatName] = useState("");
  const [catEditId, setCatEditId] = useState<number | undefined>();

  // Deal form
  const [dealForm, setDealForm] = useState<{
    id?: number;
    group: string;
    label: string;
    title: string;
    price: string;
    linesText: string;
  }>({
    group: "DEALS",
    label: "1st Deal",
    title: "",
    price: "",
    linesText: "",
  });

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q)
    );
  }, [items, search]);

  const safeItemPage = Math.min(itemPage, Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE)));
  const paginatedItems = filteredItems.slice((safeItemPage - 1) * ITEMS_PER_PAGE, safeItemPage * ITEMS_PER_PAGE);

  const safeCatPage = Math.min(catPage, Math.max(1, Math.ceil(categories.length / CATS_PER_PAGE)));
  const paginatedCats = categories.slice((safeCatPage - 1) * CATS_PER_PAGE, safeCatPage * CATS_PER_PAGE);

  const safeDealPage = Math.min(dealPage, Math.max(1, Math.ceil(deals.length / DEALS_PER_PAGE)));
  const paginatedDeals = deals.slice((safeDealPage - 1) * DEALS_PER_PAGE, safeDealPage * DEALS_PER_PAGE);

  async function saveItem(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/menu/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "item", ...itemForm }),
    });
    const d = await res.json();
    if (!res.ok) return showToast("err", d.error || "Failed to save dish");
    showToast("ok", `Saved dish "${itemForm.name}"`);
    setItemForm({
      categoryId: categories[0]?.id || 1,
      name: "",
      price: "",
      description: "",
      image: "",
      tags: [],
    });
    await onReload();
  }

  async function deleteEntity(kind: "item" | "category" | "deal", id: number, label: string) {
    if (!confirm(`Delete "${label}"?`)) return;
    const res = await fetch(`/api/admin/menu/?kind=${kind}&id=${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const d = await res.json();
      return showToast("err", d.error || "Delete failed");
    }
    showToast("ok", `Deleted "${label}"`);
    await onReload();
  }

  async function saveCategory(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/menu/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "category", id: catEditId, name: catName }),
    });
    const d = await res.json();
    if (!res.ok) return showToast("err", d.error || "Failed to save category");
    showToast("ok", `Saved category "${catName}"`);
    setCatName("");
    setCatEditId(undefined);
    await onReload();
  }

  async function saveDeal(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/menu/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "deal",
        id: dealForm.id,
        group: dealForm.group,
        label: dealForm.label,
        title: dealForm.title,
        price: dealForm.price,
        lines: dealForm.linesText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
      }),
    });
    const d = await res.json();
    if (!res.ok) return showToast("err", d.error || "Failed to save deal");
    showToast("ok", `Saved deal "${dealForm.title}"`);
    setDealForm({ group: "DEALS", label: "1st Deal", title: "", price: "", linesText: "" });
    await onReload();
  }

  async function handleDishUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await uploadAdminImage(file);
      setItemForm((f) => ({ ...f, image: result.url }));
      showToast("ok", `Uploaded ${result.url}`);
    } catch (err) {
      showToast(
        "err",
        err instanceof Error ? err.message : "Failed to upload dish photo."
      );
    } finally {
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { id: "items", label: `Dishes (${items.length})` },
          { id: "categories", label: `Categories (${categories.length})` },
          { id: "deals", label: `Value Deals (${deals.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as "items" | "categories" | "deals")}
            className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
              subTab === t.id
                ? "bg-[#141b38] text-white"
                : "bg-white border border-gray-200 text-gray-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* DISHES SUB-TAB */}
      {subTab === "items" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={saveItem}
            className="lg:col-span-5 bg-white border border-gray-200 rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-[#141b38]">
                {itemForm.id ? "Edit Dish" : "Add New Dish"}
              </h3>
              {itemForm.id && (
                <button
                  type="button"
                  onClick={() =>
                    setItemForm({
                      categoryId: categories[0]?.id || 1,
                      name: "",
                      price: "",
                      description: "",
                      image: "",
                      tags: [],
                    })
                  }
                  className="text-xs font-bold text-[#d98200] hover:underline cursor-pointer"
                >
                  + Clear / New
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">
                Category
              </label>
              <select
                value={itemForm.categoryId}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, categoryId: Number(e.target.value) }))
                }
                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-gray-600 mb-1">
                  Dish Name *
                </label>
                <input
                  type="text"
                  required
                  value={itemForm.name}
                  onChange={(e) => setItemForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">
                  Price
                </label>
                <input
                  type="text"
                  placeholder="$21.90"
                  value={itemForm.price}
                  onChange={(e) => setItemForm((f) => ({ ...f, price: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={itemForm.description}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, description: e.target.value }))
                }
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">
                Photo URL
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={itemForm.image}
                  onChange={(e) => setItemForm((f) => ({ ...f, image: e.target.value }))}
                  className="flex-1 min-w-0 rounded-xl border border-gray-200 px-3 py-2 text-sm"
                />
                <label className="inline-flex items-center gap-1 bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" /> Upload
                  <input type="file" accept="image/*" onChange={handleDishUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {["Vegetarian", "Gluten Free"].map((tag) => {
                const checked = itemForm.tags.includes(tag);
                return (
                  <label
                    key={tag}
                    className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border cursor-pointer ${
                      checked
                        ? "bg-emerald-50 border-emerald-400 text-emerald-800 font-bold"
                        : "bg-gray-50 border-gray-200 text-gray-600"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setItemForm((f) => ({
                          ...f,
                          tags: e.target.checked
                            ? [...f.tags, tag]
                            : f.tags.filter((t) => t !== tag),
                        }))
                      }
                      className="hidden"
                    />
                    {tag}
                  </label>
                );
              })}
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 bg-[#f99a08] hover:bg-[#e08900] text-black font-bold py-2.5 rounded-full cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {itemForm.id ? "Update Dish" : "Add Dish"}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-gray-200 rounded-2xl p-5 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                placeholder="Search dishes..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setItemPage(1);
                }}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-gray-50 border border-gray-200"
              />
            </div>

            <div className="divide-y divide-gray-100">
              {paginatedItems.map((it) => (
                <div
                  key={it.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {it.image && (
                      <img
                        src={it.image}
                        alt={it.name}
                        className="w-12 h-12 rounded-lg object-cover shrink-0 bg-gray-100"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-[#141b38] truncate">
                        {it.name}{" "}
                        <span className="text-[#d98200] font-extrabold">{it.price}</span>
                      </p>
                      <p className="text-xs text-gray-500 truncate">{it.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setItemForm({
                          id: it.id,
                          categoryId: it.categoryId,
                          name: it.name,
                          price: it.price,
                          description: it.description,
                          image: it.image || "",
                          tags: it.tags || [],
                        })
                      }
                      className="text-xs font-bold text-[#d98200] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteEntity("item", it.id, it.name)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <AdminPagination
              page={safeItemPage}
              totalItems={filteredItems.length}
              perPage={ITEMS_PER_PAGE}
              onPageChange={setItemPage}
            />
          </div>
        </div>
      )}

      {/* CATEGORIES SUB-TAB */}
      {subTab === "categories" && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <form
            onSubmit={saveCategory}
            className="md:col-span-5 bg-white border border-gray-200 rounded-2xl p-5 space-y-4"
          >
            <h3 className="font-bold text-lg text-[#141b38]">
              {catEditId ? "Edit Menu Category" : "Add Menu Category"}
            </h3>
            <input
              type="text"
              required
              placeholder="e.g. Appetizers (Vegetarian)"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-2 bg-[#f99a08] text-black font-bold px-5 py-2.5 rounded-full text-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" /> {catEditId ? "Update" : "Add Category"}
            </button>
          </form>

          <div className="md:col-span-7 bg-white border border-gray-200 rounded-2xl p-5 space-y-2">
            <div className="divide-y divide-gray-100">
              {paginatedCats.map((c) => (
                <div key={c.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm text-[#141b38]">{c.name}</p>
                    <p className="text-xs text-gray-400 font-mono">{c.slug}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCatEditId(c.id);
                        setCatName(c.name);
                      }}
                      className="text-xs font-bold text-[#d98200] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteEntity("category", c.id, c.name)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <AdminPagination
              page={safeCatPage}
              totalItems={categories.length}
              perPage={CATS_PER_PAGE}
              onPageChange={setCatPage}
            />
          </div>
        </div>
      )}

      {/* DEALS SUB-TAB */}
      {subTab === "deals" && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <form
            onSubmit={saveDeal}
            className="md:col-span-5 bg-white border border-gray-200 rounded-2xl p-5 space-y-3"
          >
            <h3 className="font-bold text-lg text-[#141b38]">
              {dealForm.id ? "Edit Deal" : "Add Value Deal"}
            </h3>
            <input
              type="text"
              placeholder="Group (e.g. Everyday Value Meal)"
              value={dealForm.group}
              onChange={(e) => setDealForm((f) => ({ ...f, group: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Label (e.g. 1st Deal)"
              value={dealForm.label}
              onChange={(e) => setDealForm((f) => ({ ...f, label: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Deal Title (e.g. Veg meal box)"
              value={dealForm.title}
              onChange={(e) => setDealForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Price ($15.99)"
              value={dealForm.price}
              onChange={(e) => setDealForm((f) => ({ ...f, price: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
            />
            <textarea
              rows={4}
              placeholder="Included items (one per line)"
              value={dealForm.linesText}
              onChange={(e) => setDealForm((f) => ({ ...f, linesText: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full bg-[#f99a08] text-black font-bold py-2.5 rounded-full text-sm cursor-pointer"
            >
              Save Deal
            </button>
          </form>

          <div className="md:col-span-7 space-y-3">
            {paginatedDeals.map((d) => (
              <div
                key={d.id}
                className="bg-white border border-gray-200 rounded-2xl p-4 flex items-start justify-between gap-4"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase text-[#d98200]">
                    {d.group} • {d.label}
                  </span>
                  <h4 className="font-bold text-[#141b38]">
                    {d.title} <span className="text-[#d98200]">{d.price}</span>
                  </h4>
                  <ul className="text-xs text-gray-600 mt-1 space-y-0.5">
                    {d.lines.map((l, idx) => (
                      <li key={idx}>• {l}</li>
                    ))}
                  </ul>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setDealForm({
                        id: d.id,
                        group: d.group,
                        label: d.label,
                        title: d.title,
                        price: d.price,
                        linesText: d.lines.join("\n"),
                      })
                    }
                    className="text-xs font-bold text-[#d98200] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteEntity("deal", d.id, d.title)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            <AdminPagination
              page={safeDealPage}
              totalItems={deals.length}
              perPage={DEALS_PER_PAGE}
              onPageChange={setDealPage}
            />
          </div>
        </div>
      )}
    </div>
  );
}
