import type { Metadata } from "next";
import { headers } from "next/headers";
import Script from "next/script";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import "@fontsource/roboto-slab/600.css";
import "@fontsource/roboto-slab/700.css";
import "@fontsource/roboto-slab/800.css";
import "@fontsource/playball/400.css";
import "@fontsource/arizonia/400.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import { site } from "@/lib/data";
import { fetchSiteConfigFromDb } from "@/lib/content.server";
import { fetchGlobalScriptsFromDb } from "@/lib/admin-db.server";
import { resolveHeadSchemasForPath } from "@/lib/head-schemas.server";
import { SiteChrome } from "@/components/SiteChrome";
import { GlobalScriptsRenderer } from "@/components/GlobalScriptsRenderer";
import { JsonLd } from "@/components/JsonLd";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} | Best Indian Restaurant in Wollongong`,
    template: `%s`,
  },
  description: site.tagline,
  icons: {
    icon: site.favicon,
    apple: site.favicon,
  },
  verification: {
    google: site.googleSiteVerification,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = (await headers()).get("x-pathname") || "/";
  const [siteConfig, globalScripts, headSchemas] = await Promise.all([
    fetchSiteConfigFromDb(),
    fetchGlobalScriptsFromDb(),
    resolveHeadSchemasForPath(pathname),
  ]);
  const gaId = siteConfig.analytics.ga4Ids[0];
  const gtmId = siteConfig.analytics.gtmIds[0];

  return (
    <html lang="en-AU">
      <head>
        <JsonLd data={headSchemas} />
        <GlobalScriptsRenderer html={globalScripts.headerScripts} location="head" />
      </head>
      <body className="min-h-screen flex flex-col bg-white text-gray-800 antialiased">
        {gtmId ? (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
            />
          </noscript>
        ) : null}

        <SiteChrome siteConfig={siteConfig}>{children}</SiteChrome>

        {gaId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaId}');`}
            </Script>
          </>
        ) : null}
        {gtmId ? (
          <Script id="gtm-init" strategy="afterInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`}
          </Script>
        ) : null}

        <GlobalScriptsRenderer html={globalScripts.footerScripts} location="footer" />
      </body>
    </html>
  );
}
