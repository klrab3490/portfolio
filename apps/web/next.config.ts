import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The shared types package ships TypeScript source.
  transpilePackages: ["@portfolio/shared"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
    ],
  },
};

export default nextConfig;
