"use client";

import { useEffect, useState } from "react";
import { usePreferences } from "@/components/SitePreferences";

/** Two floating buttons: open a random gem, or glide back to the top (with a progress ring). */
export function V2FloatingActions() {
  const { t } = usePreferences();
  const [showTop, setShowTop] = useState(false);
  const [scrollRatio, setScrollRatio] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const sync = () => {
      rafId = 0;
      const y = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setShowTop(y > 280);
      setScrollRatio(Math.min(1, Math.max(0, y / max)));
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(sync);
    };
    sync();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const ringRadius = 21;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - scrollRatio);

  return (
    <div className="v2-floating-actions">
      <button
        type="button"
        className="v2-float-btn v2-float-btn--contact"
        aria-label={t("随机逛一个网站", "Open a random gem")}
        title={t("随机逛一个网站", "Open a random gem")}
        onClick={() => window.dispatchEvent(new CustomEvent("gems:random"))}
      >
        <span className="v2-float-btn__icon-stack" aria-hidden="true">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
            <rect x="4" y="4" width="16" height="16" rx="4" />
            <circle cx="9" cy="9" r="1.2" fill="currentColor" stroke="none" />
            <circle cx="15" cy="15" r="1.2" fill="currentColor" stroke="none" />
            <circle cx="15" cy="9" r="1.2" fill="currentColor" stroke="none" />
            <circle cx="9" cy="15" r="1.2" fill="currentColor" stroke="none" />
            <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
          </svg>
        </span>
        <span className="v2-float-btn__label">{t("随机逛一个", "Random gem")}</span>
      </button>

      <button
        type="button"
        className="v2-float-btn v2-float-btn--top"
        data-visible={showTop ? "true" : "false"}
        tabIndex={showTop ? 0 : -1}
        aria-label={t("回到顶部", "Back to top")}
        onClick={() => {
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
        }}
      >
        <svg className="v2-float-btn__ring" viewBox="0 0 48 48" aria-hidden="true">
          <circle
            cx="24"
            cy="24"
            r={ringRadius}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeDasharray={ringCircumference}
            strokeDashoffset={ringOffset}
            strokeLinecap="round"
          />
        </svg>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" aria-hidden="true">
          <path d="M12 18V6M6.5 11.5 12 6l5.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="v2-float-btn__label">{t("回到顶部", "Back to top")}</span>
      </button>
    </div>
  );
}
