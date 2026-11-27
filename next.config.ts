import type { NextConfig } from "next";

// Static export: Kin runs fully on the client (IndexedDB + on-device AI),
// so the whole app ships as static files for Firebase Hosting. See docs/DECISIONS.md (D1).
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  experimental: {
    agentFeedback: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
