// 站点身份、文案与首页配置。设计语言沿用 linjun-blog（钴蓝 / 深空 / 发丝线）。

const origin = new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://example.com");
if (!["https:", "http:"].includes(origin.protocol) || origin.username || origin.password ||
    origin.search || origin.hash || origin.pathname !== "/") {
  throw new Error("NEXT_PUBLIC_SITE_URL must be a public HTTP(S) origin");
}
// Base path for sub-path hosting (for example a GitHub Pages project site); empty at a domain root.
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/$/, "");
if (BASE_PATH && !/^\/(?!\/)[^\s?#]*$/.test(BASE_PATH)) {
  throw new Error("NEXT_PUBLIC_BASE_PATH must be a path such as /web-gems-1000");
}
// Absolute URL base (origin plus optional base path) for feeds, sitemap and metadata.
const site = new URL(`${BASE_PATH}/`, origin);

export type ContentLocale = "zh" | "en";

export interface Localized<T = string> {
  zh: T;
  en: T;
}

/** Pick the value matching the active locale. */
export function pick<T>(locale: ContentLocale, pair: Localized<T>): T {
  return locale === "en" ? pair.en : pair.zh;
}

export const SITE_CONFIG = {
  name: "WEB GEMS",
  author: "吴林骏",
  url: site.href.replace(/\/$/, ""),
  domain: site.host,
  github: "https://github.com/wulinjun007/web-gems-1000",
  issues: "https://github.com/wulinjun007/web-gems-1000/issues",
  dataDate: "2026-12-26",
} as const;

export const GITHUB_URL: string = SITE_CONFIG.github;

/** A root-absolute public file such as /web-gems-1000.csv, adjusted for the base path. */
export const publicFile = (path: string) => `${BASE_PATH}${path}`;

/* ------------------------------------------------------------
   Site copy & metadata (per locale)
   ------------------------------------------------------------ */

export const SITE_COPY: Record<ContentLocale, {
  tagline: string;
  description: string;
  metaTitle: string;
}> = {
  zh: {
    tagline: "把全球 1000 个视觉与动效出色的网站，做成一个能翻、能搜、能随手点开的画廊。",
    description:
      "全球精品网站 Top 1000 的可视化画廊：创意工作室、WebGL 实验、趣味网站、生成艺术、AI 体验与 GitHub 开源项目，每个都配了首页实拍截图与一句中文亮点。",
    metaTitle: `${SITE_CONFIG.name} · 全球精品网站 1000 · 可视化画廊`,
  },
  en: {
    tagline: "1,000 websites with outstanding visual and motion design — a gallery you can browse, search, and open in one click.",
    description:
      "A visual gallery of the world's 1,000 best-designed websites: studios, WebGL experiments, playful tools, generative art, AI experiences and open-source gems — each with a real screenshot and a one-line note.",
    metaTitle: `${SITE_CONFIG.name} · 1,000 websites · Visual gallery`,
  },
};

/* ------------------------------------------------------------
   Hero rotating keyword (`material` picks the CSS finish)
   ------------------------------------------------------------ */

export const HOME_HERO_WORDS: Array<{ zh: string; en: string; material: string }> = [
  { zh: "动效", en: "motion", material: "chrome" },
  { zh: "3D", en: "3D", material: "glass" },
  { zh: "交互", en: "interaction", material: "matrix" },
  { zh: "创意", en: "creativity", material: "gold" },
  { zh: "灵感", en: "inspiration", material: "prism" },
];

/* ------------------------------------------------------------
   Six drawers: category labels (counts come from data/sites.json)
   ------------------------------------------------------------ */

export type CatCode = "A" | "B" | "C" | "D" | "E" | "F";

export const CATEGORY_META: Record<CatCode, {
  short: Localized;
  desc: Localized;
  accent: string;
}> = {
  A: {
    short: { zh: "创意工作室", en: "Studios" },
    desc: {
      zh: "拿过奖的创意工作室官网、设计师与开发者作品集、品牌沉浸式活动站。看排版、转场与滚动叙事。",
      en: "Award-winning studio sites, designer and developer portfolios, immersive brand campaigns. Watch the typography, transitions and scroll storytelling.",
    },
    accent: "#2338c9",
  },
  B: {
    short: { zh: "WebGL 实验", en: "WebGL labs" },
    desc: {
      zh: "以 WebGL / WebGPU / 着色器见长的实验站与创意开发者个人站，技术含量最高的一类。",
      en: "Experiment sites and creative developers working in WebGL, WebGPU and shaders — the most technical shelf.",
    },
    accent: "#6d5ce8",
  },
  C: {
    short: { zh: "趣味功能", en: "Playful tools" },
    desc: {
      zh: "一个巧妙的点子加上漂亮的实现：互动玩具、网页小游戏、好看又好用的在线工具。",
      en: "A clever idea with a beautiful build: interactive toys, browser games and online tools that look as good as they work.",
    },
    accent: "#0f766e",
  },
  D: {
    short: { zh: "生成艺术", en: "Generative art" },
    desc: {
      zh: "生成艺术、音频可视化、交互诗歌，以及获奖的数据可视化与交互式专题。",
      en: "Generative art, audio visualisers, interactive essays, and award-winning data visualisation.",
    },
    accent: "#be123c",
  },
  E: {
    short: { zh: "AI 体验", en: "AI experiences" },
    desc: {
      zh: "把 AI 做成好看好玩的网页：互动实验、模型可视化讲解、浏览器端推理体验。",
      en: "AI made visual and playful: interactive experiments, model explainers and in-browser inference demos.",
    },
    accent: "#0369a1",
  },
  F: {
    short: { zh: "开源项目", en: "Open source" },
    desc: {
      zh: "GitHub 上开源的网页体验：可在线体验也能读源码的 3D 作品集、浏览器作品与创意编码库。",
      en: "Open-source web experiences on GitHub: 3D portfolios, browser pieces and creative-coding libraries you can also read.",
    },
    accent: "#b45309",
  },
};

export const CATEGORY_ORDER: CatCode[] = ["A", "B", "C", "D", "E", "F"];

/* ------------------------------------------------------------
   Featured three (stacked plates on the home page)
   ------------------------------------------------------------ */

export const FEATURED_NAMES: string[] = ["Lusion", "The Deep Sea", "Transformer Explainer"];

/* ------------------------------------------------------------
   How the list was made — pairs with an interactive figure, in order
   ------------------------------------------------------------ */

export const PROCESS_STEPS = [
  {
    title: ["收集候选", "Collect"],
    desc: [
      "从 Httpster、One Page Love、Best Website Gallery、Hacker News、Hugging Face 与 GitHub 里捞候选，只看视觉与动效见长的网站。",
      "Gather candidates from Httpster, One Page Love, Best Website Gallery, Hacker News, Hugging Face and GitHub — only sites that lead with visual and motion design.",
    ],
  },
  {
    title: ["实测可访问", "Verify"],
    desc: [
      "每条链接都发一次 HTTP 请求；403 多半是反爬，就复检域名首页。打不开的、已改行的、被停放的，一律剔除。",
      "Every link gets a live HTTP check; a 403 usually means bot protection, so the home page is re-checked. Dead, hijacked or parked domains are dropped.",
    ],
  },
  {
    title: ["分类定名", "Categorise"],
    desc: [
      "按六类归档，再为每一条写一句中文亮点：它好在哪、值得看什么。",
      "Sort into six drawers and write a one-line note for each: what makes it good and what to look at.",
    ],
  },
  {
    title: ["截图上架", "Capture"],
    desc: [
      "用 Chrome 无头浏览器实拍每个网站的首页，裁成统一比例，拼成这个可以翻看的画廊。",
      "A headless Chrome photographs every home page, cropped to one ratio, and tiles them into this gallery you can flip through.",
    ],
  },
] as const;

/* ------------------------------------------------------------
   Footer link groups
   ------------------------------------------------------------ */

export const FOOTER_GROUPS: Array<{
  title: Localized;
  links: Array<{ label: Localized; href: string; external?: boolean; cat?: CatCode }>;
}> = [
  {
    title: { zh: "画廊", en: "Gallery" },
    links: [
      { label: { zh: "全部 1000 个", en: "All 1,000" }, href: "#gallery" },
      { label: { zh: "创意工作室", en: "Studios" }, href: "#gallery", cat: "A" },
      { label: { zh: "WebGL 实验", en: "WebGL labs" }, href: "#gallery", cat: "B" },
      { label: { zh: "趣味功能", en: "Playful tools" }, href: "#gallery", cat: "C" },
    ],
  },
  {
    title: { zh: "本站", en: "This site" },
    links: [
      { label: { zh: "编辑精选", en: "Editor's picks" }, href: "#works" },
      { label: { zh: "收录方法", en: "How it's made" }, href: "#thinking" },
      { label: { zh: "关于与反馈", en: "About & feedback" }, href: "#about" },
      { label: { zh: "灵感索引站", en: "Index sites" }, href: "#index" },
    ],
  },
  {
    title: { zh: "数据与源码", en: "Data & code" },
    links: [
      { label: { zh: "下载 CSV 名录", en: "Download CSV" }, href: publicFile("/web-gems-1000.csv"), external: true },
      { label: { zh: "GitHub 仓库", en: "GitHub repository" }, href: GITHUB_URL, external: true },
      { label: { zh: "提 Issue / PR", en: "Open an issue" }, href: SITE_CONFIG.issues, external: true },
    ],
  },
];
