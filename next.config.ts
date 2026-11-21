import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Every page reads the session cookie or the database, so nothing is
  // prerendered at build time. This keeps the build independent of MySQL.
  cacheComponents: false,
  // The dev badge is not part of the design; keep component screenshots clean.
  devIndicators: false,
  images: {
    // Posters and backdrops are already sized by TMDB's CDN (w342, w500, w1280),
    // so the browser fetches them directly instead of through the image optimizer.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "image.tmdb.org",
        pathname: "/t/p/**",
      },
    ],
  },
};

export default nextConfig;
