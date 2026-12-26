import type { NextConfig } from "next";

// Static export: `npm run build` writes a deployable site to out/.
// Set NEXT_PUBLIC_BASE_PATH (for example /web-gems-1000) when hosting under a sub-path
// such as a GitHub Pages project site; leave it empty for a root domain.
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/$/, "");

const nextConfig: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  poweredByHeader: false,
  output: "export",
  basePath,
  experimental: { inlineCss: true },
  images: { unoptimized: true },
};

export default nextConfig;
