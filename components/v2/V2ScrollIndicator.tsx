"use client";

import { usePreferences } from "@/components/SitePreferences";

import { useCallback, useEffect, useRef, useState } from "react";

const MARK_COUNT = 25;

export function V2ScrollIndicator() {
  const { t } = usePreferences();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const draggingRef = useRef(false);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;
    const sync = () => {
      rafId = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      setVisible(maxScroll > 140);
      setProgress(maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0);
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(sync);
    };
    sync();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    const observer = new ResizeObserver(onScroll);
    observer.observe(document.body);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      observer.disconnect();
    };
  }, []);

  const ratioFromClientY = useCallback((clientY: number) => {
    const track = trackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    if (rect.height <= 0) return 0;
    return Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
  }, []);

  const scrollToRatio = useCallback((ratio: number) => {
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: ratio * maxScroll, behavior: "auto" });
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    const ratio = ratioFromClientY(e.clientY);
    setHoverIdx(ratio * (MARK_COUNT - 1));
    scrollToRatio(ratio);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ratio = ratioFromClientY(e.clientY);
    setHoverIdx(ratio * (MARK_COUNT - 1));
    if (!draggingRef.current) return;
    scrollToRatio(ratio);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const onPointerLeave = () => {
    if (!draggingRef.current) setHoverIdx(null);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = 0.08;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (e.key === "ArrowDown" || e.key === "PageDown") {
      e.preventDefault();
      window.scrollTo({ top: Math.min(1, progress + step) * maxScroll, behavior: "smooth" });
    } else if (e.key === "ArrowUp" || e.key === "PageUp") {
      e.preventDefault();
      window.scrollTo({ top: Math.max(0, progress - step) * maxScroll, behavior: "smooth" });
    } else if (e.key === "Home") {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (e.key === "End") {
      e.preventDefault();
      window.scrollTo({ top: maxScroll, behavior: "smooth" });
    }
  };

  const activeIdx = progress * (MARK_COUNT - 1);
  const percent = Math.round(progress * 100);

  return (
    <div
      className="v2-scroll-indicator"
      data-visible={visible ? "true" : "false"}
      data-interactive={hoverIdx !== null || dragging ? "true" : "false"}
      style={{ "--v2-scroll-progress": progress } as React.CSSProperties}
    >
      <div
        ref={trackRef}
        className="v2-scroll-indicator__track"
        role="slider"
        aria-label={t("页面滚动位置", "Reading progress")}
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerLeave}
        onKeyDown={onKeyDown}
      >
        {Array.from({ length: MARK_COUNT }, (_, idx) => {
          const distActive = Math.abs(idx - activeIdx);
          const falloffActive = Math.exp(-(distActive * distActive) / 2.8);
          const falloffHover =
            hoverIdx !== null ? Math.exp(-Math.pow(idx - hoverIdx, 2) / 3.4) * 0.52 : 0;
          const combined = Math.min(1, Math.max(falloffActive, falloffHover));
          const scale = 0.26 + 0.74 * combined;
          const opacity = 0.22 + 0.78 * combined;
          const isAccent = distActive < 0.85;
          return (
            <span
              key={idx}
              className={`v2-scroll-indicator__mark${isAccent ? " is-active" : ""}`}
              style={
                {
                  "--mark-scale": scale.toFixed(4),
                  "--mark-opacity": opacity.toFixed(4),
                } as React.CSSProperties
              }
            />
          );
        })}
      </div>
      <span className="v2-scroll-indicator__pct" aria-hidden="true">
        {percent}%
      </span>
    </div>
  );
}
