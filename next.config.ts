import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // For every answer, also those that do not pass through proxy.ts. The content
  // policy of the pages is set there, because it changes with each request.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
  // `next dev` would otherwise write its own instruction files into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
