import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/lib/site-config";

// Written to sitemap.xml at build time for the static export.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_CONFIG.url;
  const now = new Date();

  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${base}/#gallery`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/#works`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/#thinking`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/#index`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
  ];
}
