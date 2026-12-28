"use client";

import { useMemo, useState } from "react";
import { Search, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { site } from "@/lib/site";
import { ElementorDivider } from "@/components/ElementorDivider";
import type { MenuCategory, MenuDeal } from "@/lib/data";

export function MenuExplorer({
  deals,
  categories,
}: {
  deals: MenuDeal[];
  categories: MenuCategory[];
}) {
  const [search, setSearch] = useState("");
  const [activeCat, setActiveCat] = useState<string>("all");
  const [dietFilter, setDietFilter] = useState<"all" | "Vegetarian" | "Gluten Free">("all");

  // Group deals dynamically (e.g. "Everday Value Meal", "DEALS") matching live 2-col sections
  const dealGroups = useMemo(() => {
    const map = new Map<string, MenuDeal[]>();
    for (const d of deals) {
      const g = d.group || "DEALS";
      if (!map.has(g)) map.set(g, []);
      map.get(g)!.push(d);
    }
    return Array.from(map.entries());
  }, [deals]);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories
      .filter((c) => activeCat === "all" || c.id === activeCat)
      .map((cat) => ({
        ...cat,
        items: cat.items.filter((item) => {
          const matchesSearch =
            !q ||
            item.name.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            cat.name.toLowerCase().includes(q);
          const matchesDiet = dietFilter === "all" || item.tags.includes(dietFilter);
          return matchesSearch && matchesDiet;
        }),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [categories, activeCat, search, dietFilter]);

  return (
    <div className="space-y-12 font-poppins">
      {/* Dietary & Allergen Notice */}
      <div className="rounded-[10px] bg-[#fff8ee] border border-amber-300 px-5 py-4 text-center text-[14px] text-[#2d2d2d]">
        <strong className="text-[#a15000]">Dietary &amp; Allergen Note:</strong> Vegetarian and Gluten-Free options are available across our menu. Many dishes contain dairy, nuts, or gluten — please advise our staff of any allergies when ordering.
      </div>

      {/* Deal Sections (Everyday Value Meal & DEALS) matching live 53d9dda & 8ff81d3 */}
      {dealGroups.map(([groupName, items]) => (
        <section key={groupName} className="space-y-6">
          <div className="text-center">
            <h2 className="text-[28px] sm:text-[34px] font-medium text-[#a15000]">
              {groupName}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {items.map((deal, idx) => (
              <div
                key={`${groupName}-${idx}`}
                className="bg-white shadow-[0_0_10px_0_rgba(0,0,0,0.26)] py-5 px-4 text-center space-y-2"
              >
                <h3 className="text-[24px] sm:text-[26px] font-medium text-[#a15000]">
                  {deal.label}
                </h3>
                <p className="text-[16px] font-bold text-black">
                  {deal.title} {deal.price}
                </p>
                {deal.lines.length > 0 && (
                  <div className="text-[15px] text-black leading-relaxed space-y-0.5">
                    {deal.lines.map((line, li) => (
                      <p key={li}>{line}</p>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      ))}

      {/* Quick Search, Dietary Filter & Category Jump Bar */}
      <section
        aria-label="Menu navigation and dietary filters"
        className="sticky top-[88px] z-30 bg-white/95 backdrop-blur-md border border-gray-200 rounded-[10px] p-4 shadow-[0_0_10px_0_rgba(0,0,0,0.08)] space-y-3"
      >
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="Search dishes, curries, naan, drinks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-full bg-gray-50 border border-gray-300 text-sm text-black focus:outline-none focus:border-[#a15000] focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {(["all", "Vegetarian", "Gluten Free"] as const).map((diet) => (
              <button
                key={diet}
                type="button"
                onClick={() => setDietFilter(diet)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  dietFilter === diet
                    ? "bg-black text-[#f99a08] border-black"
                    : "bg-white text-black border-gray-300 hover:border-[#a15000]"
                }`}
              >
                {diet === "all" ? "All Dietary" : diet}
              </button>
            ))}
            <a
              href={site.orderOnlineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-[#f99a08] hover:bg-black text-black hover:text-white text-xs font-semibold px-4 py-1.5 rounded-full transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" /> Order Online
            </a>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setActiveCat("all")}
            className={`px-3.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              activeCat === "all"
                ? "bg-black text-[#f99a08]"
                : "bg-gray-100 text-black hover:bg-amber-100"
            }`}
          >
            All Categories ({categories.length})
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveCat(c.id)}
              className={`px-3.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                activeCat === c.id
                  ? "bg-black text-[#f99a08]"
                  : "bg-gray-100 text-black hover:bg-amber-100"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </section>

      {/* Menu Categories matching live Elementor horizontal image-box rows */}
      {filteredCategories.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-[10px] border border-gray-200">
          <UtensilsCrossed className="w-10 h-10 text-[#a15000] mx-auto mb-3" />
          <p className="text-black font-medium">No dishes matched your filter.</p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setActiveCat("all");
              setDietFilter("all");
            }}
            className="mt-3 text-sm font-semibold text-[#a15000] hover:underline cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="space-y-14">
          {filteredCategories.map((cat) => (
            <section key={cat.id} id={cat.id}>
              {/* Centered Poppins 34px #A15000 WCAG AA Heading + Double Divider */}
              <div className="text-center mb-8">
                <h2 className="text-[28px] sm:text-[34px] font-medium text-[#a15000] leading-tight">
                  {cat.name}
                </h2>
                <ElementorDivider align="center" variant="dark" />
              </div>

              {/* Vertical Menu Item Rows matching .elementor-position-left image-box */}
              <div className="space-y-7 max-w-[1050px] mx-auto">
                {cat.items.map((item, idx) => (
                  <article
                    key={`${cat.id}-${idx}`}
                    className="flex flex-col md:flex-row items-center gap-4 md:gap-5 text-center md:text-left pb-6 border-b border-gray-100 last:border-none"
                  >
                    <div className="w-[71%] max-w-[260px] md:w-[18%] md:max-w-[175px] shrink-0">
                      <img
                        src={
                          item.image ||
                          "/media/wp-content/uploads/2023/11/loho02.png"
                        }
                        alt={item.alt || item.name}
                        loading="lazy"
                        className="w-full aspect-[4/3] object-cover rounded-[10px]"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="text-[18px] sm:text-[22px] font-medium text-black leading-snug mb-1.5">
                        {item.name}
                        {item.price ? (
                          <span className="text-gray-700 font-medium">
                            {" ....................... "}
                            <span className="text-black font-semibold">
                              {item.price}
                            </span>
                          </span>
                        ) : null}
                      </h3>

                      {item.description && (
                        <p className="text-[15px] font-normal text-black leading-relaxed">
                          {item.description}
                        </p>
                      )}

                      {item.tags.length > 0 && (
                        <div className="flex flex-wrap justify-center md:justify-start gap-1.5 mt-2">
                          {item.tags.map((tag) => (
                            <span
                              key={tag}
                              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                                tag === "Vegetarian"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-amber-50 text-[#a15000] border border-amber-200"
                              }`}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
