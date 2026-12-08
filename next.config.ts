import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Nodemailer is a Node server dependency; keep it out of the client bundle.
  serverExternalPackages: ['nodemailer'],
  experimental: {
    agentFeedback: true,
    agentUpgrade: "security",
  },
  cacheComponents: true,
  partialPrefetching: true,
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
