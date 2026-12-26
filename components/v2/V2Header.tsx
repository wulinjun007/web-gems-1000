"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePreferences, LanguageSwitcher, type V2ThemeMode } from "@/components/SitePreferences";
import { SITE_CONFIG } from "@/lib/site-config";
import { LogoMark, V2SegmentedControl } from "./V2Primitives";

const NAV_LINKS = [
  { href: "#gallery", zh: "画廊", en: "Gallery" },
  { href: "#works", zh: "精选", en: "Picks" },
  { href: "#thinking", zh: "方法", en: "Method" },
  { href: "#about", zh: "关于", en: "About" },
] as const;

export function V2Header() {
  const { locale, t, v2Theme, resolvedV2Theme, setV2Theme } = usePreferences();
  const [scrolled, setScrolled] = useState(false);
  const [darkNav, setDarkNav] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hoverPill, setHoverPill] = useState<{ left: number; width: number; visible: boolean }>({
    left: 0,
    width: 0,
    visible: false,
  });
  const menuRef = useRef<HTMLDivElement>(null);

  const mobileThemeOptions = useMemo<Array<{ value: V2ThemeMode; label: string }>>(
    () => [
      { value: "system", label: t("系统", "System") },
      { value: "light", label: t("浅色", "Light") },
      { value: "dark", label: t("深色", "Dark") },
    ],
    [t],
  );

  useEffect(() => {
    const syncHeaderTone = () => {
      setScrolled(window.scrollY > 14);
      const hero = document.querySelector(".v2-hero");
      if (!hero || resolvedV2Theme !== "dark") {
        setDarkNav(false);
        return;
      }
      const horizon = hero.getBoundingClientRect().bottom - (window.innerWidth <= 640 ? 120 : 160);
      setDarkNav(36 < horizon);
    };
    syncHeaderTone();
    const rafId = window.requestAnimationFrame(syncHeaderTone);
    window.addEventListener("scroll", syncHeaderTone, { passive: true });
    window.addEventListener("resize", syncHeaderTone, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", syncHeaderTone);
      window.removeEventListener("resize", syncHeaderTone);
    };
  }, [resolvedV2Theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const moveHoverPill = useCallback((target: HTMLElement) => {
    const container = menuRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    setHoverPill({ left: tRect.left - cRect.left, width: tRect.width, visible: true });
  }, []);

  return (
    <>
      <header
        className={`v2-nav${scrolled ? " v2-nav--scrolled" : ""}${darkNav ? " v2-nav--over-dark" : ""}`}
        onPointerLeave={(e) => {
          if (e.pointerType !== "mouse") return;
          setHoverPill((prev) => ({ ...prev, visible: false }));
        }}
      >
        <nav className="v2-nav__content" aria-label={t("主导航", "Main navigation")}>
          <div className="v2-nav__brand">
            <a href="#top" className="v2-nav__logo" aria-label={`${SITE_CONFIG.name} ${t("首页", "home")}`}>
              <LogoMark />
              <span className="v2-nav__logo-wordmark">{SITE_CONFIG.name}</span>
            </a>
          </div>

          <div
            ref={menuRef}
            className="v2-nav__menu"
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") setHoverPill((prev) => ({ ...prev, visible: false }));
            }}
          >
            <span
              className="v2-nav__hover-pill"
              aria-hidden="true"
              data-visible={hoverPill.visible ? "true" : "false"}
              style={{
                transform: `translate3d(${hoverPill.left}px, 0, 0)`,
                width: `${hoverPill.width}px`,
              }}
            />
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="v2-nav__item"
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") moveHoverPill(e.currentTarget);
                }}
                onFocus={(e) => moveHoverPill(e.currentTarget)}
              >
                {t(link.zh, link.en)}
              </a>
            ))}
          </div>

          <div className="v2-nav__controls">
            <LanguageSwitcher />
            <button
              type="button"
              className="v2-nav__mobile-toggle"
              aria-label={t("打开导航菜单", "Open menu")}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile Navigation Drawer */}
      <button
        type="button"
        className="v2-drawer-backdrop"
        data-open={mobileOpen ? "true" : "false"}
        tabIndex={mobileOpen ? 0 : -1}
        aria-hidden={!mobileOpen}
        inert={!mobileOpen}
        aria-label={t("关闭导航抽屉", "Close navigation")}
        onClick={() => setMobileOpen(false)}
      />
      <div
        className="v2-drawer"
        data-open={mobileOpen ? "true" : "false"}
        role="dialog"
        aria-modal={mobileOpen ? "true" : undefined}
        aria-hidden={!mobileOpen}
        inert={!mobileOpen}
        aria-label={t("移动端导航", "Mobile navigation")}
      >
        <div className="v2-drawer__header">
          <div className="v2-drawer__brand">
            <LogoMark />
            <strong>{SITE_CONFIG.name}</strong>
          </div>
          <button
            type="button"
            className="v2-drawer__close"
            tabIndex={mobileOpen ? 0 : -1}
            aria-label={t("关闭菜单", "Close menu")}
            onClick={() => setMobileOpen(false)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <nav className="v2-drawer__links" aria-label={t("移动端栏目", "Sections")}>
          {NAV_LINKS.map((item, idx) => (
            <a
              key={item.href}
              href={item.href}
              tabIndex={mobileOpen ? 0 : -1}
              style={{ "--link-i": idx } as React.CSSProperties}
              onClick={() => setMobileOpen(false)}
            >
              <span>{t(item.zh, item.en)}</span>
              <span className="v2-drawer__link-arrow" aria-hidden="true">→</span>
            </a>
          ))}
        </nav>
        <div className="v2-drawer__footer">
          <span className="v2-drawer__footer-label">{t("外观主题", "Theme")}</span>
          <V2SegmentedControl
            options={mobileThemeOptions}
            value={v2Theme}
            onChange={setV2Theme}
            ariaLabel={t("切换外观主题", "Change theme")}
            className="v2-drawer__theme-control"
          />
        </div>
      </div>
    </>
  );
}
