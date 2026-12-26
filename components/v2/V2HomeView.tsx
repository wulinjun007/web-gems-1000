"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePreferences } from "@/components/SitePreferences";
import {
  CATEGORY_META,
  FEATURED_NAMES,
  HOME_HERO_WORDS,
  SITE_COPY,
  pick,
  publicFile,
  type CatCode,
} from "@/lib/site-config";
import { formatStars, gemId, type Gem } from "@/lib/gallery";
import "./V2Practice.css";
import { V2HeroCanvas } from "./V2HeroCanvas";
import { V2Gallery } from "./V2Gallery";
import { V2PracticeThinking } from "./V2PracticeThinking";
import { V2PracticeWorks, type FeaturedWorkItem } from "./V2PracticeWorks";
import {
  V2Categories,
  V2IndexSites,
  V2Share,
  V2Stats,
  V2StatsGlow,
  type IndexSite,
} from "./V2HomeSections";

const HERO_WORDS = HOME_HERO_WORDS;

function HeroKeyword({ locale }: { locale: "zh" | "en" }) {
  const button = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const advance = useCallback(() => {
    setIndex((current) => (current + 1) % HERO_WORDS.length);
  }, []);

  useEffect(() => {
    if (!button.current || hovered || keyboardFocus) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      if (visible && !document.hidden && !motion.matches) {
        timer = window.setTimeout(advance, 2700);
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    observer.observe(button.current);
    motion.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      motion.removeEventListener("change", schedule);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [advance, hovered, keyboardFocus, index]);

  const previous = (index + HERO_WORDS.length - 1) % HERO_WORDS.length;
  return (
    <button
      type="button"
      ref={button}
      className="v2-hero__keyword"
      aria-label={locale === "zh" ? `切换关键词，当前为${HERO_WORDS[index][locale]}` : `Next keyword, currently ${HERO_WORDS[index][locale]}`}
      onClick={advance}
      onPointerEnter={(event) => setHovered(event.pointerType === "mouse")}
      onPointerLeave={() => setHovered(false)}
      onFocus={(event) => setKeyboardFocus(event.currentTarget.matches(":focus-visible"))}
      onBlur={() => setKeyboardFocus(false)}
    >
      {HERO_WORDS.map(({ zh, en, material }, i) => {
        const word = locale === "zh" ? zh : en;
        return (
          <span
            key={word}
            aria-hidden={i !== index}
            data-position={i === index ? "current" : i === previous ? "out" : "next"}
            data-material={material}
            data-word={word}
          >
            {word}
          </span>
        );
      })}
    </button>
  );
}

function categoryLabel(code: CatCode, locale: "zh" | "en") {
  return pick(locale, CATEGORY_META[code].short);
}

const hasPicture = (item: Gem) => item.shot === "thumb" || item.shot === "og" || item.shot === "card";

function buildFeatured(items: readonly Gem[], locale: "zh" | "en"): FeaturedWorkItem[] {
  const chosen: Gem[] = [];
  for (const name of FEATURED_NAMES) {
    const hit = items.find((item) => item.name === name && hasPicture(item));
    if (hit) chosen.push(hit);
  }
  for (const item of items) {
    if (chosen.length >= 3) break;
    if (item.shot === "thumb" && !chosen.includes(item)) chosen.push(item);
  }
  return chosen.slice(0, 3).map((item, i) => ({
    index: String(i + 1).padStart(2, "0"),
    n: item.n,
    title: item.name,
    desc: item.desc,
    tags: [categoryLabel(item.cat, locale), ...(item.repo ? [`★ ${formatStars(item.stars || 0)}`] : [])],
    kicker: categoryLabel(item.cat, locale),
    href: item.repo ? item.demo || item.url : item.url,
    cover: publicFile(`/thumbs/${gemId(item.n)}.webp`),
  }));
}

export function V2HomeView({
  items,
  counts,
  indexSites,
}: {
  items: Gem[];
  counts: Record<CatCode, number>;
  indexSites: IndexSite[];
}) {
  const { locale, t } = usePreferences();
  const featured = useMemo(() => buildFeatured(items, locale), [items, locale]);
  const shots = useMemo(() => items.filter((item) => item.shot === "thumb").length, [items]);
  const repos = useMemo(() => items.filter((item) => item.repo).length, [items]);

  return (
    <main id="top" className="v2-main">
      {/* 1. Hero */}
      <section className="v2-hero" aria-labelledby="v2-hero-title">
        <div className="v2-hero__content v2-section-inner">
          <h1
            id="v2-hero-title"
            lang={locale}
            aria-label={t("用好奇心打开 1000 个网站", "Open 1000 websites with curiosity")}
          >
            {locale === "en" ? (
              <>
                <span>Open 1000 sites</span>
                <span className="v2-hero__phrase">
                  <span>with</span>
                  <HeroKeyword key={locale} locale={locale} />
                </span>
              </>
            ) : (
              <>
                <span>用</span>
                <span className="v2-hero__phrase">
                  <HeroKeyword key={locale} locale={locale} />
                </span>
                <span>打开 1000 个网站</span>
              </>
            )}
          </h1>
          <p className="v2-hero__description">{SITE_COPY[locale].tagline}</p>
          <div className="v2-hero__actions">
            <a href="#gallery" className="v2-btn v2-btn--main v2-btn--lg v2-btn--capsule">
              <span>{t("开始浏览", "Start browsing")}</span>
              <span className="v2-btn__arrow" aria-hidden="true">↓</span>
            </a>
            <a href="#thinking" className="v2-btn v2-btn--ghost v2-btn--lg v2-btn--capsule">
              <span>{t("看看怎么选的", "How it's made")}</span>
              <span className="v2-btn__arrow" aria-hidden="true">→</span>
            </a>
          </div>
        </div>

        <V2HeroCanvas />

        <a href="#gallery" className="v2-hero__scroll-cue" aria-label={t("向下滚动探索", "Scroll down to browse")}>
          <span className="v2-hero__scroll-line" aria-hidden="true" />
        </a>
      </section>

      {/* 2. The gallery: 1,000 screenshot cards with filters, search and a preview dialog */}
      <V2Gallery items={items} counts={counts} />

      {/* 3. #thinking — how the list was made (four interactive figures) */}
      <V2PracticeThinking />

      {/* 4. #works — three plates that stack on scroll */}
      {featured.length > 0 && <V2PracticeWorks works={featured} />}

      {/* 5. #categories — six drawers as product cards */}
      <V2Categories counts={counts} />

      {/* 6. Rolling counters */}
      <V2Stats total={items.length} shots={shots} repos={repos} />

      {/* 7. #index — appendix: index sites outside the 1,000 */}
      {indexSites.length > 0 && <V2IndexSites items={indexSites} />}

      {/* 8. #about — feedback & downloads */}
      <V2Share />

      {/* 9. Engineering notes with the glowing grid */}
      <V2StatsGlow />
    </main>
  );
}
