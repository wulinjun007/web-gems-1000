"use client";

import "./HeroField.css";
import { useEffect, useRef, useState } from "react";
import { usePreferences } from "@/components/SitePreferences";
import { createHeroFieldEngine, type HeroFieldEngine } from "./HeroFieldScene";

const INTERACTIVE_OR_TEXT_SELECTOR =
  "h1, p, a, button, input, textarea, select, [role='button']";

export function V2HeroCanvas() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<HeroFieldEngine | null>(null);
  const { resolvedV2Theme } = usePreferences();
  const [ready, setReady] = useState(false);

  // Sync theme changes directly to the live engine without recreating buffers
  useEffect(() => {
    engineRef.current?.setTheme(resolvedV2Theme === "dark");
  }, [resolvedV2Theme]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const heroEl = (wrap.closest(".v2-hero") as HTMLElement | null) ?? wrap;
    const actionsEl = heroEl.querySelector<HTMLElement>(".v2-hero__actions");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

    const engine = createHeroFieldEngine(canvas, {
      isDark: resolvedV2Theme === "dark",
      reducedMotion: motionQuery.matches,
    });
    engineRef.current = engine;

    let currentScrollShift = 0;

    const syncContentParallax = (progress: number) => {
      if (motionQuery.matches) {
        currentScrollShift = 0;
        heroEl.style.removeProperty("--hero-scroll-shift");
        heroEl.style.removeProperty("--hero-scroll-opacity");
        return;
      }
      // Lift hero content smoothly faster than horizon glide so CTA buttons never collide on scroll
      const clamped = Math.max(0, Math.min(1, progress));
      const shiftPx = clamped * 84;
      const opacity = Math.max(0.14, 1 - clamped * 1.12);
      currentScrollShift = shiftPx;
      heroEl.style.setProperty("--hero-scroll-shift", `${shiftPx.toFixed(1)}px`);
      heroEl.style.setProperty("--hero-scroll-opacity", opacity.toFixed(3));
    };

    const measureSafeTop = () => {
      if (!actionsEl) return;
      const heroRect = heroEl.getBoundingClientRect();
      const actRect = actionsEl.getBoundingClientRect();
      if (heroRect.height <= 0 || actRect.height <= 0) return;
      // Compensate for active scroll parallax shift so resting CTA clearance stays invariant
      const restingBottom = actRect.bottom - heroRect.top + currentScrollShift;
      engine.setSafeTop(restingBottom);
    };

    const measureAndResize = () => {
      const w = Math.max(wrap.clientWidth, 320);
      const h = Math.max(wrap.clientHeight, 480);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      measureSafeTop();
      engine.resize(w, h, dpr);
    };

    const computeScrollProgress = (immediate = false) => {
      const rect = heroEl.getBoundingClientRect();
      const span = Math.max(rect.height * 0.85, 1);
      const progress = Math.max(0, Math.min(1.25, -rect.top / span));
      syncContentParallax(progress);
      engine.setScrollProgress(progress, immediate);
    };

    computeScrollProgress(true);
    measureAndResize();

    // Re-measure once webfonts settle to keep desktop CTA clearance exact
    let cancelled = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          if (!cancelled) measureSafeTop();
        })
        .catch(() => {});
    }

    let inView = true;
    let tabVisible = !document.hidden;

    const syncRunning = () => {
      if (inView && tabVisible && !motionQuery.matches) {
        engine.start();
      } else {
        engine.stop();
        if (motionQuery.matches) {
          engine.renderStatic();
        }
      }
    };

    // Passive scroll tracking (never hijacks scrolling; fully reversible)
    const onScroll = () => {
      computeScrollProgress(false);
    };

    // Passive pointer gravity field (mouse / pen only; zero text/link interference)
    const onPointerMove = (e: PointerEvent) => {
      if (!finePointerQuery.matches && e.pointerType !== "mouse") return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      engine.setPointer(nx, ny, true);
    };

    const onPointerLeave = () => {
      engine.setPointer(0.5, 0.45, false);
    };

    // Prevent browser default multi-click text highlight ONLY when rapidly clicking blank hero space
    // (never intercepts normal text selection, direct double/triple-click on copy, links, or touch scroll)
    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0 || e.detail < 2) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest(INTERACTIVE_OR_TEXT_SELECTOR)) return;
      e.preventDefault();
    };

    // Passive click/tap signal pulse (never prevents default navigation or scrolling)
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const target = e.target as HTMLElement | null;
      const rect = wrap.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Skip links, buttons, or inputs so navigation feels clean and crisp
      if (target?.closest("a, button, input, textarea, select, [role='button']")) {
        return;
      }

      engine.triggerPulse(x, y, { subtle: false, countForEgg: true });
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      engine.setReducedMotion(e.matches);
      computeScrollProgress(true);
      syncRunning();
    };

    const onVisibility = () => {
      tabVisible = !document.hidden;
      syncRunning();
    };

    const ro = new ResizeObserver((entries) => {
      if (entries.some(({ target }) => target === wrap)) measureAndResize();
      else measureSafeTop();
      computeScrollProgress(false);
    });
    ro.observe(wrap);
    // A locale switch can change the text height without resizing the canvas.
    const content = heroEl.querySelector(".v2-hero__content");
    if (content) ro.observe(content);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
        syncRunning();
      },
      { rootMargin: "80px 0px", threshold: 0.01 },
    );
    io.observe(heroEl);

    window.addEventListener("scroll", onScroll, { passive: true });
    heroEl.addEventListener("mousedown", onMouseDown);
    heroEl.addEventListener("pointermove", onPointerMove, { passive: true });
    heroEl.addEventListener("pointerleave", onPointerLeave, { passive: true });
    heroEl.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    motionQuery.addEventListener("change", onMotionChange);

    // Paint initial frame synchronously and mark canvas ready
    if (motionQuery.matches) {
      engine.renderStatic();
    } else {
      engine.start();
    }
    setReady(true);

    return () => {
      cancelled = true;
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      heroEl.removeEventListener("mousedown", onMouseDown);
      heroEl.removeEventListener("pointermove", onPointerMove);
      heroEl.removeEventListener("pointerleave", onPointerLeave);
      heroEl.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("visibilitychange", onVisibility);
      motionQuery.removeEventListener("change", onMotionChange);
      heroEl.style.removeProperty("--hero-scroll-shift");
      heroEl.style.removeProperty("--hero-scroll-opacity");
      engine.destroy();
      engineRef.current = null;
    };
    // Initial theme is synced via the dedicated effect above to keep buffers persistent
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={wrapRef}
      className="v2-hero__shader"
      data-ready={ready ? "true" : "false"}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="v2-hero__canvas" />
      <div className="v2-hero__top-scrim" />
      <div className="v2-hero__horizon-veil" />
    </div>
  );
}
