export type Appearance = "system" | "light" | "dark";
export type ColorScheme = "love" | "dark" | "ambient" | "easy" | "submissive" | "dominant";

/** Colour schemes a phone can pick. `alwaysDark` schemes have no light variant. */
export const COLOR_SCHEMES: ReadonlyArray<{ id: ColorScheme; label: string; hint: string; alwaysDark: boolean; bar: { light: string; dark: string } }> = [
  { id: "ambient", label: "Ambient", hint: "Jemné přelivy", alwaysDark: false, bar: { light: "#FAFAFC", dark: "#101315" } },
  { id: "love", label: "Love", hint: "Růžová, červená", alwaysDark: false, bar: { light: "#FDF7F8", dark: "#1A0E11" } },
  { id: "easy", label: "Easy", hint: "Klidné, tlumené", alwaysDark: false, bar: { light: "#F8F6EF", dark: "#1B1F1C" } },
  { id: "dark", label: "Dark", hint: "Hluboká černá", alwaysDark: true, bar: { light: "#050505", dark: "#050505" } },
  { id: "submissive", label: "Submissive", hint: "Černá a vínová", alwaysDark: true, bar: { light: "#0D0508", dark: "#0D0508" } },
  { id: "dominant", label: "Dominant", hint: "Černá a zlatá", alwaysDark: true, bar: { light: "#0A0907", dark: "#0A0907" } },
];
export const DEFAULT_SCHEME: ColorScheme = "ambient";

export function parseScheme(value: unknown): ColorScheme {
  return COLOR_SCHEMES.find((scheme) => scheme.id === value)?.id ?? DEFAULT_SCHEME;
}

export function schemeInfo(scheme: ColorScheme) {
  return COLOR_SCHEMES.find((item) => item.id === scheme) ?? COLOR_SCHEMES[0]!;
}

/** Light or dark surfaces for the chosen appearance; always-dark schemes win over the switch. */
export function resolveTheme(appearance: Appearance, scheme: ColorScheme, systemDark: boolean): "light" | "dark" {
  if (schemeInfo(scheme).alwaysDark) return "dark";
  return appearance === "system" ? (systemDark ? "dark" : "light") : appearance;
}
