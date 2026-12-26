"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Locale = "zh" | "en";
export type V2ThemeMode = "system" | "light" | "dark";
export type Translate = (zh: string, en: string) => string;

interface PreferencesContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: Translate;
  v2Theme: V2ThemeMode;
  resolvedV2Theme: "light" | "dark";
  setV2Theme: (next: V2ThemeMode) => void;
}

const LOCALE_KEY = "blog_language";
const V2_THEME_KEY = "blog_theme";

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function readPreference(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function remember(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Preferences still work within this page when storage is restricted.
  }
}

export function SitePreferences({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("zh");
  const [v2Theme, setV2ThemeState] = useState<V2ThemeMode>("dark");
  const [systemDark, setSystemDark] = useState(false);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    remember(LOCALE_KEY, next);
    const url = new URL(window.location.href);
    if (url.searchParams.has("lang") && url.searchParams.get("lang") !== next) {
      url.searchParams.set("lang", next);
      window.history.replaceState(null, "", url);
    }
  }, []);

  useEffect(() => {
    const restoreLanguage = () => {
      const lang = new URLSearchParams(window.location.search).get("lang");
      if (lang === "en" || lang === "zh") setLocale(lang);
      else if (readPreference(LOCALE_KEY) === "en") setLocaleState("en");
    };
    restoreLanguage();
    window.addEventListener("popstate", restoreLanguage);
    const theme = readPreference(V2_THEME_KEY);
    if (theme === "light" || theme === "dark" || theme === "system") setV2ThemeState(theme);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(media.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    media.addEventListener("change", onChange);
    return () => {
      window.removeEventListener("popstate", restoreLanguage);
      media.removeEventListener("change", onChange);
    };
  }, [setLocale]);

  const resolvedV2Theme = v2Theme === "system" ? (systemDark ? "dark" : "light") : v2Theme;

  useEffect(() => {
    document.documentElement.lang = locale === "en" ? "en" : "zh-CN";
    document.documentElement.dataset.v2Theme = resolvedV2Theme;
  }, [locale, resolvedV2Theme]);

  const setV2Theme = useCallback((next: V2ThemeMode) => {
    setV2ThemeState(next);
    remember(V2_THEME_KEY, next);
  }, []);

  const t = useCallback<Translate>((zh, en) => locale === "en" ? en : zh, [locale]);
  const value = useMemo(
    () => ({ locale, setLocale, t, v2Theme, resolvedV2Theme, setV2Theme }),
    [locale, setLocale, t, v2Theme, resolvedV2Theme, setV2Theme],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error("Missing SitePreferences");
  return value;
}

export function LanguageSwitcher() {
  const { locale, setLocale, t } = usePreferences();
  return (
    <div
      className="language-switcher"
      role="group"
      aria-label={t("切换语言", "Language")}
      data-locale={locale}
    >
      <span className="language-switcher__indicator" aria-hidden="true" />
      {(["zh", "en"] as const).map((lang) => (
        <button
          key={lang}
          type="button"
          lang={lang === "zh" ? "zh-CN" : "en"}
          className="language-switcher__btn"
          aria-label={lang === "zh" ? "中文" : "English"}
          aria-pressed={locale === lang}
          data-selected={locale === lang}
          onClick={() => setLocale(lang)}
        >
          {lang === "zh" ? "CN" : "EN"}
        </button>
      ))}
    </div>
  );
}
