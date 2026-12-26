import type { CatCode } from "@/lib/site-config";

export type ShotKind = "" | "thumb" | "og" | "card";

export interface Gem {
  /** 1..1000 — the numbering used in 全球精品网站Top1000.md */
  n: number;
  /** Display name (for repositories: the repo part) */
  name: string;
  desc: string;
  /** Primary destination: the site URL, or the GitHub repository URL for open-source entries */
  url: string;
  cat: CatCode;
  /** Which picture to show: real home-page capture ("thumb"), GitHub social card ("og"),
   *  the site's own share card when the page is behind a bot wall ("card"), or none */
  shot: ShotKind;
  /** Display host, e.g. lusion.co */
  host: string;
  /** "owner/repo" for GitHub entries */
  repo?: string;
  stars?: number;
  /** Live demo URL of a repository, when one exists */
  demo?: string;
}

export interface GemData {
  generated: string;
  items: Gem[];
}

export function catCounts(data: GemData): Record<CatCode, number> {
  const counts = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 } as Record<CatCode, number>;
  for (const item of data.items) counts[item.cat] += 1;
  return counts;
}

/** 122741 -> "123k", 4015 -> "4k", 812 -> "812" */
export function formatStars(stars: number): string {
  if (stars >= 1000) return `${Math.round(stars / 100) / 10}k`.replace(".0k", "k");
  return String(stars);
}

/** 0001-style id used for screenshot file names */
export function gemId(n: number): string {
  return String(n).padStart(4, "0");
}
