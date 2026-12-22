import Link from "next/link";
import { site as defaultSite, type SiteConfig } from "@/lib/site";

export function FloatingLeftButtons({
  siteConfig = defaultSite,
}: {
  siteConfig?: SiteConfig;
}) {
  return (
    <div
      className="floating-buttons"
      role="navigation"
      aria-label="Quick Actions"
    >
      {/* <Link href="/diwali-buffet/">Diwali Buffet</Link> */}
      <Link href="/weekend-special/">Weekend Special</Link>
      <a
        href={siteConfig.orderOnlineUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        Order Online
      </a>
      <Link href="/book-a-table/">Book A Table</Link>
    </div>
  );
}
