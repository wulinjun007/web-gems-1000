import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/lib/site-config";

// Written to robots.txt at build time for the static export.
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: `${SITE_CONFIG.url}/sitemap.xml`,
  };
}
