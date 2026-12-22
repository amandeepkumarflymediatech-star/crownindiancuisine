"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PromoBannerModal } from "@/components/PromoBannerModal";
import { ChristmasEffects } from "@/components/ChristmasEffects";
import { FloatingLeftButtons } from "@/components/FloatingLeftButtons";
import type { SiteConfig } from "@/lib/site";

export function SiteChrome({
  siteConfig,
  children,
}: {
  siteConfig: SiteConfig;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <SiteHeader siteConfig={siteConfig} />
      <main className="flex-1">{children}</main>
      <SiteFooter siteConfig={siteConfig} />
      <FloatingLeftButtons siteConfig={siteConfig} />
      <PromoBannerModal siteConfig={siteConfig} />
      <ChristmasEffects />
    </>
  );
}
