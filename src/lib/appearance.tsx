import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { DEFAULT_SCHEME, parseScheme, resolveTheme, schemeInfo, type Appearance, type ColorScheme } from "@/lib/color-schemes";

export type { Appearance, ColorScheme };
const STORAGE_KEY = "protebe-appearance";
const SCHEME_KEY = "protebe-color-scheme";
const AppearanceContext = createContext<{
  appearance: Appearance;
  setAppearance: (appearance: Appearance) => void;
  scheme: ColorScheme;
  setScheme: (scheme: ColorScheme) => void;
}>({ appearance: "system", setAppearance: () => {}, scheme: DEFAULT_SCHEME, setScheme: () => {} });

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [appearance, setMode] = useState<Appearance>("system");
  const [scheme, setSchemeState] = useState<ColorScheme>(DEFAULT_SCHEME);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === "light" || stored === "dark" || stored === "system") setMode(stored);
      setSchemeState(parseScheme(localStorage.getItem(SCHEME_KEY)));
    } catch { /* Preferences remain available when storage is blocked. */ }
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const theme = resolveTheme(appearance, scheme, media.matches);
      document.documentElement.dataset["theme"] = theme;
      document.documentElement.dataset["scheme"] = scheme;
      document.documentElement.classList.toggle("dark", theme === "dark");
      document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
        meta.content = schemeInfo(scheme).bar[theme];
        meta.removeAttribute("media");
      });
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [appearance, scheme]);

  const setAppearance = (mode: Appearance) => {
    setMode(mode);
    try { localStorage.setItem(STORAGE_KEY, mode); } catch { /* Keep the in-memory choice. */ }
  };
  const setScheme = (next: ColorScheme) => {
    setSchemeState(next);
    try { localStorage.setItem(SCHEME_KEY, next); } catch { /* Keep the in-memory choice. */ }
  };

  return <AppearanceContext.Provider value={{ appearance, setAppearance, scheme, setScheme }}>{children}</AppearanceContext.Provider>;
}

export function useAppearance() {
  return useContext(AppearanceContext);
}
