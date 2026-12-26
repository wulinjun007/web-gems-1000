import fs from "node:fs";
import path from "node:path";
import type { GemData } from "@/lib/gallery";

/** Read the 1,000-entry catalogue once at build time (server side only). */
export function getGemData(): GemData {
  const file = path.join(process.cwd(), "data", "sites.json");
  return JSON.parse(fs.readFileSync(file, "utf8")) as GemData;
}
