import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { site } from "@/lib/data";
import { InquiryForm } from "@/components/InquiryForm";

export function BlogContactSidebar({
  pageTitle = "Blog Inquiry",
  showActions = false,
}: {
  pageTitle?: string;
  showActions?: boolean;
}) {
  return (
    <aside className="space-y-6 lg:sticky lg:top-28">
      {/* Live Elementor #F99A08 Orange Contact Box */}
      <div className="bg-[#f99a08] rounded-[10px] shadow-[0_0_10px_0_rgba(0,0,0,0.25)] p-5 sm:p-6">
        <h2 className="font-arizonia text-[36px] sm:text-[42px] font-medium text-white leading-none mb-4">
          Contact Us
        </h2>
        <InquiryForm
          embedded
          surface="orange"
          variant="contact"
          pageTitle={pageTitle}
          heading="Contact Us"
        />
      </div>

      {showActions && (
        <div className="bg-black text-white rounded-[10px] shadow-[0_0_10px_0_rgba(0,0,0,0.2)] p-5 space-y-3 font-poppins">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#f99a08]">
            Crown Indian Cuisine • Wollongong
          </p>
          <p className="text-xs text-gray-300 leading-relaxed">
            {site.address} • {site.phoneDisplay}
          </p>
          <div className="flex flex-col gap-2 pt-1">
            <a
              href={site.orderOnlineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-[#f99a08] hover:bg-white text-black font-semibold text-xs py-2.5 px-4 rounded-full transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" /> Order Online
            </a>
            <Link
              href="/book-a-table/"
              className="inline-flex items-center justify-center border border-white/25 hover:border-[#f99a08] text-white font-semibold text-xs py-2.5 px-4 rounded-full transition-colors"
            >
              Book A Table
            </Link>
          </div>
        </div>
      )}
    </aside>
  );
}
