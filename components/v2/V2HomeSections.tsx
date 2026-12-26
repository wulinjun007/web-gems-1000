"use client";

import { usePreferences } from "@/components/SitePreferences";
import {
  CATEGORY_META,
  CATEGORY_ORDER,
  GITHUB_URL,
  SITE_CONFIG,
  pick,
  publicFile,
  type CatCode,
} from "@/lib/site-config";
import { RollingNumber, V2Reveal } from "./V2Primitives";

/* ------------------------------------------------------------
   Little orbital globe for the featured drawer card
   ------------------------------------------------------------ */
const GLOBE_ROWS = Array.from({ length: 71 }, (_, i) => {
  const angle = ((i - 35) * Math.PI) / 72;
  const x = 130 * Math.cos(angle);
  const y = 130 * Math.sin(angle);
  const bend = (x * x) / 180;
  return `M-${x.toFixed(2)} ${y.toFixed(2)}q${x.toFixed(2)} ${bend.toFixed(2)} ${(2 * x).toFixed(2)} 0`;
}).join("");

function ProductGlobe() {
  return (
    <svg className="v2-product-card__globe" viewBox="-200 -200 400 400" fill="none" stroke="currentColor" aria-hidden="true">
      <defs>
        <radialGradient id="product-ink" gradientUnits="userSpaceOnUse" cx="-46" cy="-65" r="210">
          <stop stopColor="currentColor" stopOpacity="0.22" />
          <stop offset="0.8" stopColor="currentColor" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.46" />
        </radialGradient>
      </defs>
      <circle r="151" strokeDasharray="2 5" opacity="0.38" />
      <g transform="rotate(-24)">
        <path d="M0 -175V175" opacity="0.22" />
        <path
          className="v2-product-card__dots"
          d={GLOBE_ROWS}
          stroke="url(#product-ink)"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeDasharray="0.01 5"
        />
        <path d="M-126 -34A193 45 0 1 0 126 -34" />
        <g fill="currentColor" stroke="none">
          <circle cx="-170" cy="21" r="4" />
          <circle cx="184" cy="-13.5" r="3" />
          <circle cy="-151" r="3" />
        </g>
        <circle className="v2-product-card__signal" cx="-170" cy="21" r="9" />
      </g>
    </svg>
  );
}

function CategoryIcon({ id }: { id: CatCode }) {
  return (
    <span className="v2-product-card__icon-box" style={{ "--icon-accent": CATEGORY_META[id].accent } as React.CSSProperties} aria-hidden="true">
      {id === "A" && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
          <path d="M8 10.5 12 13l4-2.5M12 13v4" strokeLinecap="round" />
        </svg>
      )}
      {id === "B" && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
          <path d="M12 12 20 7.5M12 12v9M12 12 4 7.5" />
        </svg>
      )}
      {id === "C" && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="12" cy="12" r="8.5" />
          <path d="M9 10h.01M15 10h.01" strokeWidth="2.4" />
          <path d="M8.5 14.5c1 1.2 2.1 1.8 3.5 1.8s2.5-.6 3.5-1.8" />
        </svg>
      )}
      {id === "D" && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12h2.5l2-6 4 12 3-9 1.8 3H21" />
        </svg>
      )}
      {id === "E" && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <rect x="7" y="7" width="10" height="10" rx="2.5" />
          <path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.2 5.2 7 7M17 17l1.8 1.8M18.8 5.2 17 7M7 17l-1.8 1.8" />
        </svg>
      )}
      {id === "F" && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="6" cy="6" r="2.2" />
          <circle cx="6" cy="18" r="2.2" />
          <circle cx="18" cy="8" r="2.2" />
          <path d="M6 8.4v7.4M18 10.4c0 4-6 3.2-12 5.4" />
        </svg>
      )}
    </span>
  );
}

/* ============================================================
   #categories — six drawers, the first one featured with a globe
   ============================================================ */
export function V2Categories({ counts }: { counts: Record<CatCode, number> }) {
  const { locale, t } = usePreferences();

  const handleCardPointerMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--glow-x", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--glow-y", `${e.clientY - rect.top}px`);
  };

  const jump = (cat: CatCode) => {
    window.dispatchEvent(new CustomEvent("gems:filter", { detail: { cat } }));
  };

  return (
    <section id="categories" className="v2-section" aria-labelledby="v2-categories-title">
      <div className="v2-section-inner">
        <V2Reveal>
          <p className="v2-section-kicker">{t("六个抽屉", "SIX DRAWERS")}</p>
          <h2 id="v2-categories-title" className="v2-section-title">
            {t("分门别类，", "Sorted into ")}
            <span>{t("按心情去逛", "a drawer for every mood")}</span>
          </h2>
        </V2Reveal>

        <div className="v2-product-grid">
          {CATEGORY_ORDER.map((code, idx) => {
            const featured = idx === 0;
            const meta = CATEGORY_META[code];
            const label = pick(locale, meta.short);
            return (
              <V2Reveal key={code} delay={(idx % 3) * 65}>
                <a
                  href="#gallery"
                  onClick={() => jump(code)}
                  className={`v2-product-card${featured ? " v2-product-card--featured" : ""}`}
                  onMouseMove={handleCardPointerMove}
                >
                  <span className="v2-card-mark v2-card-mark--tr" aria-hidden="true" />
                  <span className="v2-card-mark v2-card-mark--bl" aria-hidden="true" />
                  {featured && <ProductGlobe />}
                  <div className="v2-product-card__heading">
                    <CategoryIcon id={code} />
                    <h3>
                      {label}
                      <span className="v2-product-card__count"> {counts[code]}</span>
                    </h3>
                    {!featured && <span className="v2-product-card__chev" aria-hidden="true">→</span>}
                  </div>
                  <p>{pick(locale, meta.desc)}</p>
                  {featured && (
                    <span className="v2-product-card__more">
                      {t("去画廊看这一类", "Browse this drawer")}
                      <span aria-hidden="true">→</span>
                    </span>
                  )}
                </a>
              </V2Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   Statistics — four rolling counters (audience) & three engineering notes
   ============================================================ */
export function V2Stats({
  total,
  shots,
  repos,
}: {
  total: number;
  shots: number;
  repos: number;
}) {
  const { t } = usePreferences();
  return (
    <section className="v2-statistics v2-statistics--audience" aria-label={t("数据概览", "At a glance")}>
      <div className="v2-section-inner v2-statistics__grid v2-statistics__grid--audience">
        <div>
          <RollingNumber value={`${total}`} />
          <span>{t("收录网站", "Sites collected")}</span>
        </div>
        <div>
          <RollingNumber value={`${shots}`} />
          <span>{t("首页实拍截图", "Home-page captures")}</span>
        </div>
        <div>
          <RollingNumber value="6" />
          <span>{t("大类别", "Drawers")}</span>
        </div>
        <div>
          <RollingNumber value={`${repos}`} />
          <span>{t("GitHub 开源项目", "Open-source repos")}</span>
        </div>
      </div>
    </section>
  );
}

export function V2StatsGlow() {
  const { t } = usePreferences();
  const handleMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--glow-x", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--glow-y", `${e.clientY - rect.top}px`);
  };
  return (
    <section className="v2-statistics v2-statistics--grid" aria-label={t("站点说明", "About this build")}>
      <div
        className="v2-section-inner v2-statistics__grid v2-statistics__grid--glow"
        onMouseMove={handleMove}
      >
        <div>
          <RollingNumber value="0" />
          <span>{t("第三方追踪与外部字体请求", "Third-party trackers or external font requests")}</span>
        </div>
        <div>
          <RollingNumber value="1" />
          <span>{t("张静态页面，纯前端筛选", "Static page, filtered entirely in the browser")}</span>
        </div>
        <div>
          <RollingNumber value="2" />
          <span>{t("套主题，深浅随心切换", "Themes — light and dark, your call")}</span>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   #about — share & feedback panel
   ============================================================ */
export function V2Share() {
  const { locale, t } = usePreferences();
  return (
    <section id="about" className="v2-section v2-share" aria-labelledby="v2-share-title">
      <V2Reveal className="v2-section-inner v2-share__panel">
        <span className="v2-card-mark v2-card-mark--tr" aria-hidden="true" />
        <span className="v2-card-mark v2-card-mark--bl" aria-hidden="true" />
        <svg
          className="v2-share__plane"
          width="200"
          height="46"
          viewBox="0 0 200 46"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 36C25 42 54 35 52 22C50 11 34 18 40 29C46 40 67 39 82 27" strokeDasharray="2 5" strokeWidth="1.5" opacity=".55" />
          <path d="M84 17 119 4 108 39 99 25 84 17Z" fill="var(--v2-accent-soft)" strokeWidth="2" />
          <path d="M119 4 99 25 96 36 103 31" strokeWidth="2" />
        </svg>
        <h2 id="v2-share-title" className="v2-section-title">
          {t("发现了好网站，", "Found a good site ")}
          <span>{t("告诉我", "I missed?")}</span>
        </h2>
        <p>
          {t(
            "这份清单会继续长大。", "This list keeps growing. "
          )}
          <span>{t(
            "如果你知道某个视觉或动效特别出色的网站还没在里面，欢迎到 GitHub 提 Issue 或 PR，把链接和一句亮点发给我。",
            "If you know a site with outstanding visual or motion design that isn't here yet, open an issue or a PR on GitHub with the link and a one-line note.",
          )}</span>
        </p>
        <div className="v2-share__actions">
          <a
            href={SITE_CONFIG.issues}
            className="v2-btn v2-btn--main v2-btn--lg v2-btn--capsule"
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3a8 8 0 0 0-2.5 15.6c.4.1.5-.2.5-.4v-1.5c-2.2.5-2.7-1-2.7-1-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.8 1.2.8.7 1.2 1.8.9 2.3.7.1-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4 0-.9.3-1.6.8-2.1-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.2.8a7.5 7.5 0 0 1 4 0c1.5-1 2.2-.8 2.2-.8.5 1.1.2 1.9.1 2.1.5.5.8 1.2.8 2.1 0 3.1-1.8 3.8-3.6 4 .3.3.6.8.6 1.6v2c0 .2.1.5.5.4A8 8 0 0 0 12 3Z" />
            </svg>
            {t("去 GitHub 提 Issue", "Open an issue on GitHub")}
          </a>
          <a
            href={publicFile("/web-gems-1000.csv")}
            className="v2-btn v2-btn--ghost v2-btn--lg v2-btn--capsule"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("下载 CSV 名录", "Download the CSV")}
            <span className="v2-btn__arrow" aria-hidden="true">↓</span>
          </a>
          <a
            href={GITHUB_URL}
            className="v2-btn v2-btn--ghost v2-btn--lg v2-btn--capsule"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("GitHub 仓库", "GitHub repository")}
            <span className="v2-btn__arrow" aria-hidden="true">↗</span>
          </a>
        </div>
        <div className="v2-share__meta">
          <span>
            {t("数据更新于", "Data as of")} {SITE_CONFIG.dataDate}
          </span>
          <span>
            {t("共", "Total")} 1000 {t("条，每条都经过可访问性检测", "entries, each checked for reachability")}
          </span>
        </div>
      </V2Reveal>
    </section>
  );
}

/* ============================================================
   #index — appendix: galleries, awards and feeds worth following
   ============================================================ */
export interface IndexSite {
  name: string;
  url: string;
  desc: string;
}

export function V2IndexSites({ items }: { items: readonly IndexSite[] }) {
  const { t } = usePreferences();
  return (
    <section id="index" className="v2-section v2-index" aria-labelledby="v2-index-title">
      <div className="v2-section-inner">
        <header className="v2-index__head">
          <V2Reveal>
            <p className="v2-section-kicker">{t("附录 · 持续发现", "APPENDIX · KEEP DISCOVERING")}</p>
            <h2 id="v2-index-title" className="v2-section-title">
              {t("灵感索引站，", "Where new gems ")}
              <span>{t("自己去找", "keep turning up")}</span>
            </h2>
          </V2Reveal>
          <V2Reveal delay={80}>
            <p className="v2-index__note">
              {t(
                "这些是持续更新好作品、或者把好网站整理成册的站点，不在 1000 个名额之内，留作你下一轮寻宝的起点。",
                "Galleries, awards and feeds that keep surfacing good work — outside the 1,000, and a fine starting point for your next treasure hunt.",
              )}
            </p>
          </V2Reveal>
        </header>
        <V2Reveal delay={60}>
          <ul className="v2-index__list">
            {items.map((site) => (
              <li key={site.url} className="v2-index__item">
                <a href={site.url} target="_blank" rel="noopener noreferrer">
                  <span className="v2-index__name">
                    {site.name}
                    <span aria-hidden="true">↗</span>
                  </span>
                  <span className="v2-index__desc">{site.desc}</span>
                </a>
              </li>
            ))}
          </ul>
        </V2Reveal>
      </div>
    </section>
  );
}
