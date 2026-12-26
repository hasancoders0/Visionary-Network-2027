import { privatePathRoots } from "./src/lib/seo/private-paths.mjs";

/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return privatePathRoots.map((path) => ({
      source: `/${path}/:path*`,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
  },
  /* config options here */
  experimental: {
    // Keep production builds within the tighter memory limits of shared hosting.
    webpackMemoryOptimizations: true,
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
