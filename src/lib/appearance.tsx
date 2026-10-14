import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Appearance = "system" | "light" | "dark";
const STORAGE_KEY = "protebe-appearance";
const AppearanceContext = createContext<{
  appearance: Appearance;
  setAppearance: (appearance: Appearance) => void;
}>({ appearance: "system", setAppearance: () => {} });

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [appearance, setMode] = useState<Appearance>("system");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === "light" || stored === "dark" || stored === "system") setMode(stored);
    } catch { /* Preferences remain available when storage is blocked. */ }
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const theme = appearance === "system" ? (media.matches ? "dark" : "light") : appearance;
      document.documentElement.dataset["theme"] = theme;
      document.documentElement.classList.toggle("dark", theme === "dark");
      document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
        meta.content = theme === "dark" ? "#101315" : "#FAFAFC";
        meta.removeAttribute("media");
      });
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [appearance]);

  const setAppearance = (mode: Appearance) => {
    setMode(mode);
    try { localStorage.setItem(STORAGE_KEY, mode); } catch { /* Keep the in-memory choice. */ }
  };

  return <AppearanceContext.Provider value={{ appearance, setAppearance }}>{children}</AppearanceContext.Provider>;
}

export function useAppearance() {
  return useContext(AppearanceContext);
}