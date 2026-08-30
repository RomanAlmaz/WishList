import type { NextConfig } from "next";
import path from "path";

const repoRoot = path.join(__dirname, "..");
const contentDir = path.join(repoRoot, "content");
const djangoOrigin = process.env.DJANGO_ORIGIN ?? "http://127.0.0.1:8000";

const nextConfig: NextConfig = {
  // Hide Next.js "N" dev overlay in the corner
  devIndicators: false,

  // Monorepo: allow bundling ../content (and file tracing)
  outputFileTracingRoot: repoRoot,

  turbopack: {
    root: repoRoot,
    resolveAlias: {
      "@content": contentDir,
    },
  },

  // Same-origin /api in browser -> Django (cookies / session simpler)
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${djangoOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
