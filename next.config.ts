import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdf-parse", "@cascadeflow/core"],
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
