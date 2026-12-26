"use client";

import { Exploded, Loupe, Relay, Riffle } from "@lucasmarkes/hairline/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { usePreferences } from "@/components/SitePreferences";
import { V2Reveal } from "./V2Primitives";

import { PROCESS_STEPS } from "@/lib/site-config";

const THINKING_STEPS = [
  {
    ...PROCESS_STEPS[0],
    Figure: Riffle,
    label: ["调研资料卡，可移动指针或用方向键逐张翻看", "Use the pointer or arrow keys to flip through the research cards."],
    intensity: 0.72,
  },
  {
    ...PROCESS_STEPS[1],
    Figure: Loupe,
    label: ["移动放大镜，查看纸面上的细节", "Move the magnifier to inspect details on the page."],
    intensity: 0.75,
  },
  {
    ...PROCESS_STEPS[2],
    Figure: Exploded,
    label: ["左右移动拆开应用界面，上下移动查看各层", "Move left or right to separate the interface, then up or down to inspect each layer."],
    intensity: 0.76,
  },
  {
    ...PROCESS_STEPS[3],
    Figure: Relay,
    label: ["移向不同节点，逐段点亮分享路径", "Move between nodes to light up each part of the path."],
    intensity: 0.45,
  },
] as const;

const lastStep = THINKING_STEPS.length - 1;
const numberOf = (i: number) => String(i + 1).padStart(2, "0");

export function V2PracticeThinking() {
  const { resolvedV2Theme, locale, t } = usePreferences();
  const sectionRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(1);
  const [pointed, setPointed] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);

  // The single-row layout has a connecting line. Hairline handles its own drawing
  // and pauses offscreen, so only the progress line needs a scroll listener.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const rail = window.matchMedia("(min-width: 961px) and (prefers-reduced-motion: no-preference)");
    let frame = 0;
    const measure = () => {
      frame = 0;
      const top = section.getBoundingClientRect().top / window.innerHeight;
      setProgress(Math.max(0, Math.min(1, (0.88 - top) / 0.64)));
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    const stop = () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.cancelAnimationFrame(frame);
      frame = 0;
    };
    const sync = () => {
      stop();
      if (!rail.matches) {
        setProgress(1);
        return;
      }
      measure();
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", schedule, { passive: true });
    };
    sync();
    rail.addEventListener("change", sync);
    return () => {
      stop();
      rail.removeEventListener("change", sync);
    };
  }, [locale]);

  const active = pointed ?? focused;
  const fill = active === null ? progress : active / lastStep;
  const current = Math.round(fill * lastStep);

  return (
    <section
      ref={sectionRef}
      id="thinking"
      className="v2-section v2-section--spacious v2-thinking-flow"
      aria-labelledby="v2-thinking-title"
      style={{ "--think-progress": fill } as CSSProperties}
    >
      <div className="v2-section-inner">
        <V2Reveal>
          <h2 id="v2-thinking-title" className="v2-section-title v2-section-title--muted">
            <strong>{t("从几千个候选里，", "From thousands of candidates ")}</strong>
            {t("挑出一千个能逛的", "down to a thousand worth browsing.")}
          </h2>
        </V2Reveal>

        <div className="v2-thinking-rail" aria-hidden="true">
          <div className="v2-thinking-rail__track">
            <span className="v2-thinking-rail__fill" />
          </div>
          <div className="v2-thinking-rail__nodes">
            {THINKING_STEPS.map(({ title }, i) => (
              <div
                key={title[0]}
                className="v2-thinking-rail__node"
                data-reached={i <= current}
                data-current={i === current}
              >
                <span className="v2-thinking-rail__dot" />
                <span className="v2-thinking-rail__num">{numberOf(i)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="v2-principle-grid">
          {THINKING_STEPS.map(({ title, desc, Figure, intensity, label }, i) => (
            <V2Reveal key={title[0]} delay={40 + i * 70}>
              <article
                className="v2-principle v2-principle--traced"
                data-spotlight={i === current}
                tabIndex={Figure === Riffle ? undefined : 0}
                onPointerEnter={() => setPointed(i)}
                onPointerLeave={() => setPointed(null)}
                onPointerCancel={() => setPointed(null)}
                onFocus={(event) => {
                  if (event.target.matches(":focus-visible")) setFocused(i);
                }}
                onBlur={() => setFocused(null)}
              >
                <div className="v2-principle__visual">
                  <Figure
                    className="v2-principle__figure"
                    theme={resolvedV2Theme}
                    label={t(label[0], label[1])}
                    intensity={intensity}
                    play={active === null || active === i}
                  />
                </div>
                <h3>
                  <span className="v2-principle__idx">{numberOf(i)}</span>
                  {t(title[0], title[1])}
                </h3>
                <p>{t(desc[0], desc[1])}</p>
              </article>
            </V2Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
