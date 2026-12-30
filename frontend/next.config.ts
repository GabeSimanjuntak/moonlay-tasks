import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The development badge would cover the user menu. Errors are still shown.
  devIndicators: false,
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
