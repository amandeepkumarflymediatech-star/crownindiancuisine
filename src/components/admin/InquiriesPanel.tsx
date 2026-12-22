"use client";

import { useMemo, useState } from "react";
import { Phone, Mail, Calendar, Users } from "lucide-react";
import { AdminPagination } from "./AdminPagination";
import type { InquiryItem } from "./types";

export function InquiriesPanel({
  inquiries,
  onStatusChange,
}: {
  inquiries: InquiryItem[];
  onStatusChange: (id: number, status: "new" | "confirmed" | "archived") => Promise<void>;
}) {
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const PER_PAGE = 8;

  const filtered = useMemo(() => {
    if (filter === "all") return inquiries;
    return inquiries.filter((i) => i.variant === filter);
  }, [inquiries, filter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#141b38]">
            Bookings &amp; Contact Inquiries
          </h2>
          <p className="text-xs text-gray-500">
            All submissions saved in MySQL and emailed via Nodemailer.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {["all", "booking", "catering", "event", "contact"].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => {
                setFilter(v);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize cursor-pointer ${
                filter === v
                  ? "bg-[#141b38] text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-gray-500 py-10 text-center">
          No inquiries found in MySQL yet.
        </p>
      ) : (
        <>
          {/* Mobile & Tablet Card View */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
            {paginated.map((inq) => (
              <div
                key={inq.id}
                className="border border-gray-200 rounded-xl p-4 space-y-3 bg-gray-50/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 capitalize">
                    {inq.variant}
                  </span>
                  <select
                    value={inq.status}
                    onChange={(e) =>
                      onStatusChange(
                        inq.id,
                        e.target.value as "new" | "confirmed" | "archived"
                      )
                    }
                    className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold"
                  >
                    <option value="new">New</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <div>
                  <p className="font-bold text-[#141b38]">{inq.name}</p>
                  <div className="text-xs text-gray-600 space-y-1 mt-1">
                    <p className="flex items-center gap-1.5 break-all">
                      <Mail className="w-3.5 h-3.5 text-[#f99a08] shrink-0" />
                      {inq.email}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#f99a08] shrink-0" />
                      {inq.phone}
                    </p>
                    {(inq.preferred_date || inq.preferred_time) && (
                      <p className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#f99a08] shrink-0" />
                        {[inq.preferred_date, inq.preferred_time].filter(Boolean).join(" at ")}
                      </p>
                    )}
                    {inq.guests && (
                      <p className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#f99a08] shrink-0" />
                        {inq.guests} guests
                      </p>
                    )}
                  </div>
                </div>

                <p className="text-xs text-gray-700 bg-white p-2.5 rounded-lg border border-gray-100">
                  {inq.message}
                </p>

                <div className="flex items-center justify-between text-[11px] text-gray-400">
                  <span>{new Date(inq.created_at).toLocaleString("en-AU")}</span>
                  <span>{inq.email_sent ? "Email sent" : "Email pending"}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden lg:block">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-[#fffaf2] text-left text-xs uppercase text-[#141b38]">
                  <th className="p-3 border-b">Type</th>
                  <th className="p-3 border-b">Guest</th>
                  <th className="p-3 border-b">Reservation Details</th>
                  <th className="p-3 border-b">Message</th>
                  <th className="p-3 border-b">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paginated.map((inq) => (
                  <tr key={inq.id} className="align-top">
                    <td className="p-3">
                      <span className="inline-block px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 capitalize">
                        {inq.variant}
                      </span>
                      <p className="text-[11px] text-gray-400 mt-1">
                        {new Date(inq.created_at).toLocaleString("en-AU")}
                      </p>
                    </td>
                    <td className="p-3">
                      <p className="font-bold text-[#141b38]">{inq.name}</p>
                      <p className="text-xs text-gray-600">{inq.email}</p>
                      <p className="text-xs text-gray-600">{inq.phone}</p>
                    </td>
                    <td className="p-3 text-xs text-gray-600">
                      {inq.preferred_date && <p>Date: {inq.preferred_date}</p>}
                      {inq.preferred_time && <p>Time: {inq.preferred_time}</p>}
                      {inq.guests && <p>Guests: {inq.guests}</p>}
                      <p className="text-gray-400">Page: {inq.page_title}</p>
                    </td>
                    <td className="p-3 text-xs text-gray-700 max-w-xs">{inq.message}</td>
                    <td className="p-3">
                      <select
                        value={inq.status}
                        onChange={(e) =>
                          onStatusChange(
                            inq.id,
                            e.target.value as "new" | "confirmed" | "archived"
                          )
                        }
                        className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold"
                      >
                        <option value="new">New</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="archived">Archived</option>
                      </select>
                      <p className="text-[11px] text-gray-400 mt-1">
                        {inq.email_sent ? "Email sent" : "Email pending"}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <AdminPagination
            page={safePage}
            totalItems={filtered.length}
            perPage={PER_PAGE}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
