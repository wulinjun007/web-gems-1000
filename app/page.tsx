import fs from "node:fs";
import path from "node:path";
import { catCounts } from "@/lib/gallery";
import { getGemData } from "@/lib/gallery-data";
import { SITE_CONFIG } from "@/lib/site-config";
import { V2HomeView } from "@/components/v2/V2HomeView";
import type { IndexSite } from "@/components/v2/V2HomeSections";

function getIndexSites(): IndexSite[] {
  const file = path.join(process.cwd(), "data", "index-sites.json");
  if (!fs.existsSync(file)) return [];
  return JSON.parse(fs.readFileSync(file, "utf8")) as IndexSite[];
}

export default function HomePage() {
  const data = getGemData();
  const counts = catCounts(data);
  const indexSites = getIndexSites();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_CONFIG.name,
    url: `${SITE_CONFIG.url}/`,
    description: "全球精品网站 Top 1000 的可视化画廊",
    inLanguage: "zh-CN",
    author: {
      "@type": "Person",
      name: SITE_CONFIG.author,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <V2HomeView items={data.items} counts={counts} indexSites={indexSites} />
    </>
  );
}
