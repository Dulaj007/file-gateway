import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // `next dev` would otherwise write its own instruction files into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
