"use client";

import { useEffect, useRef } from "react";
import { usePreferences } from "@/components/SitePreferences";
import { V2Reveal } from "./V2Primitives";

export interface FeaturedWorkItem {
  readonly index: string;
  readonly n: number;
  readonly title: string;
  readonly desc: string;
  readonly tags: readonly string[];
  /** small label in the plate meta line: the drawer name */
  readonly kicker: string;
  /** destination opened by the plate link */
  readonly href: string;
  /** large screenshot (800×500 webp) or null for the ghost numeral */
  readonly cover: string | null;
}

const setVar = (el: HTMLElement, name: string, value: string) => {
  if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value);
};

/** Three illustrated plates that stack on scroll (native sticky + a cover measurement). */
export function V2PracticeWorks({ works }: { works: readonly FeaturedWorkItem[] }) {
  const { t } = usePreferences();
  const deckRef = useRef<HTMLDivElement>(null);
  const plateRefs = useRef<Array<HTMLElement | null>>([]);

  // Gallery deck: plates stack with native sticky positioning. This only measures how
  // far each plate is covered by the next one and publishes --deck-cover / --deck-enter,
  // so the covered plate can recede. Nothing here moves the page or captures scrolling.
  useEffect(() => {
    const deck = deckRef.current;
    if (!deck || works.length < 2) return;

    const plates = () => plateRefs.current.filter((el): el is HTMLElement => el !== null);

    let frame = 0;
    let listening = false;
    let observer: IntersectionObserver | null = null;

    const clear = () => {
      for (const el of plates()) {
        el.style.removeProperty("--deck-cover");
        el.style.removeProperty("--deck-enter");
        if (el.dataset.covered === "true") {
          delete el.dataset.covered;
          el.querySelector("a")?.removeAttribute("tabindex");
        }
      }
    };

    const measure = () => {
      frame = 0;
      const list = plates();
      const first = list[0];
      if (!first) return;

      if (window.getComputedStyle(first).position !== "sticky") {
        clear();
        return;
      }

      const stickyTop = Number.parseFloat(window.getComputedStyle(first).top) || 0;

      for (let i = 0; i < list.length; i++) {
        const el = list[i];
        const next = list[i + 1];
        if (!next) {
          setVar(el, "--deck-cover", "0");
          continue;
        }

        const height = el.offsetHeight;
        const nextTop = next.getBoundingClientRect().top;
        const covered = Math.min(1, Math.max(0, (stickyTop + height - nextTop) / Math.max(1, height)));
        const value = covered.toFixed(4);

        setVar(el, "--deck-cover", value);
        setVar(next, "--deck-enter", value);

        const hidden = covered >= 0.995;
        if ((el.dataset.covered === "true") !== hidden) {
          el.dataset.covered = hidden ? "true" : "false";
          const link = el.querySelector("a");
          if (link) {
            if (hidden) link.setAttribute("tabindex", "-1");
            else link.removeAttribute("tabindex");
          }
        }
      }
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };

    const stop = () => {
      if (!listening) return;
      listening = false;
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
    };

    const start = () => {
      if (listening) return;
      listening = true;
      measure();
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", schedule, { passive: true });
    };

    if (!window.IntersectionObserver) {
      start();
      return stop;
    }

    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) start();
        else stop();
      },
      { rootMargin: "320px 0px 320px 0px" },
    );
    observer.observe(deck);

    return () => {
      stop();
      observer?.disconnect();
    };
  }, [works.length]);

  const handleSurfacePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--glow-x", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--glow-y", `${e.clientY - rect.top}px`);
  };

  const total = String(works.length).padStart(2, "0");

  return (
    <section
      id="works"
      className="v2-section v2-section--spacious v2-works-gallery"
      aria-labelledby="v2-works-title"
    >
      <div className="v2-works-gallery__backdrop" aria-hidden="true">
        <div className="v2-works-gallery__dots" />
      </div>

      <div className="v2-section-inner v2-works-gallery__inner">
        <header className="v2-works-gallery__head">
          <V2Reveal>
            <h2 id="v2-works-title" className="v2-section-title">
              {t("先挑三个，", "Three to start with ")}
              <span>{t("直接看", "right away")}</span>
            </h2>
          </V2Reveal>
          <V2Reveal className="v2-works-gallery__intro-wrap" delay={90}>
            <p className="v2-works-gallery__intro">
              {t(
                "如果只有五分钟，从这三张开始：一个把 3D 做进官网的工作室、一个能滚到海底的网站、一个把 Transformer 拆开给你看的讲解。向下滚动，三张卡片会一张张叠上来。",
                "If you only have five minutes, start with these three: a studio that put real-time 3D on its home page, a site you can scroll into the deep sea, and an explainer that takes a Transformer apart. Keep scrolling — the plates stack as you go.",
              )}
            </p>
          </V2Reveal>
        </header>

        <div ref={deckRef} className="v2-works-gallery__deck">
          {works.map((work, idx) => {
            const last = idx === works.length - 1;
            return (
              <article
                key={work.index}
                ref={(el) => {
                  plateRefs.current[idx] = el;
                }}
                className="v2-work-plate"
                data-deck-card
                data-deck-last={last ? "true" : "false"}
              >
                <div className="v2-work-plate__surface" onPointerMove={handleSurfacePointerMove}>
                  <div className="v2-work-plate__body">
                    <div className="v2-work-plate__meta" aria-hidden="true">
                      <span className="v2-work-plate__meta-index">{work.index}</span>
                      <span className="v2-work-plate__meta-count">/ {total}</span>
                      <span className="v2-work-plate__meta-rule" />
                      <span className="v2-work-plate__meta-year">{work.kicker}</span>
                    </div>

                    <h3 className="v2-work-plate__title">
                      <a
                        href={work.href}
                        className="v2-work-plate__link"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span className="v2-work-plate__title-text">{work.title}</span>
                      </a>
                    </h3>

                    <p className="v2-work-plate__desc">{work.desc}</p>

                    {work.tags.length > 0 && (
                      <ul className="v2-work-plate__tags">
                        {work.tags.map((tag) => (
                          <li key={tag}>{tag}</li>
                        ))}
                      </ul>
                    )}

                    <div className="v2-work-plate__foot">
                      <span className="v2-work-plate__cta" aria-hidden="true">
                        <span>{t("去逛逛", "Visit")}</span>
                        <span className="v2-work-plate__cta-arrow">↗</span>
                      </span>
                      <span className="v2-work-plate__caption">No. {String(work.n).padStart(4, "0")}</span>
                    </div>
                  </div>

                  <div
                    className={`v2-work-plate__cover${work.cover ? "" : " v2-work-plate__cover--blank"}`}
                    style={
                      {
                        "--cover-x": "50%",
                        "--cover-y": "0%",
                        "--cover-wide-y": "0%",
                      } as React.CSSProperties
                    }
                    aria-hidden="true"
                  >
                    <div className="v2-work-plate__parallax">
                      <div className="v2-work-plate__media">
                        {work.cover ? (
                          <img
                            src={work.cover}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            draggable={false}
                          />
                        ) : (
                          <span className="v2-work-plate__ghost">{work.index}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <span className="v2-work-plate__shade" aria-hidden="true" />
                </div>
              </article>
            );
          })}
          <div className="v2-works-gallery__hold" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
