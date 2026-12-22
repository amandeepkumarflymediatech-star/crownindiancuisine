import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      {
        source: "/menu",
        destination: "/our-menu/",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
