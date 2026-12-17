import { Check, Crown, Feather, Heart, Leaf, Monitor, Moon, MoonStar, Sparkles, Sun, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppearance, type Appearance, type ColorScheme } from "@/lib/appearance";
import { COLOR_SCHEMES, schemeInfo } from "@/lib/color-schemes";
import { audio } from "@/lib/sound";

const OPTIONS = [
  { value: "system", label: "Automaticky", icon: Monitor },
  { value: "light", label: "Světlý", icon: Sun },
  { value: "dark", label: "Tmavý", icon: Moon },
] as const;

const SCHEME_ICONS: Record<ColorScheme, LucideIcon> = {
  ambient: Sparkles,
  love: Heart,
  easy: Leaf,
  dark: MoonStar,
  submissive: Feather,
  dominant: Crown,
};

export function AppearanceSettings() {
  const { appearance, setAppearance, scheme, setScheme } = useAppearance();
  const alwaysDark = schemeInfo(scheme).alwaysDark;
  const select = (mode: Appearance) => {
    if (appearance === mode) return;
    audio.haptic("selection");
    setAppearance(mode);
  };
  const pick = (next: ColorScheme) => {
    if (scheme === next) return;
    audio.haptic("selection");
    setScheme(next);
  };

  return (
    <section className="mt-6" aria-labelledby="appearance-title">
      <h2 id="appearance-title" className="mb-3 text-base font-semibold">Vzhled</h2>
      <div role="group" aria-label="Vzhled aplikace" className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-secondary/65 p-1">
        {OPTIONS.map(({ value, label, icon: Icon }) => (
          <Button key={value} variant="ghost" aria-pressed={appearance === value} disabled={alwaysDark} onClick={() => select(value)}
            className={`h-16 min-w-0 flex-col gap-1 rounded-lg px-1 text-xs ${appearance === value ? "bg-card text-foreground shadow-sm hover:bg-card" : "text-muted-foreground"}`}>
            <Icon className="size-5" /><span>{label}</span>
          </Button>
        ))}
      </div>
      {alwaysDark && <p role="status" className="mt-2 text-xs text-muted-foreground">Schéma {schemeInfo(scheme).label} je vždy tmavé.</p>}

      <div className="mb-3 mt-6 grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2">
        <h3 id="scheme-title" className="text-base font-semibold">Barevné schéma</h3>
        <p className="text-xs text-muted-foreground">Jen pro tento telefon</p>
      </div>
      <div role="group" aria-labelledby="scheme-title" className="grid grid-cols-3 gap-2">
        {COLOR_SCHEMES.map(({ id, label, hint }) => {
          const Icon = SCHEME_ICONS[id];
          const active = scheme === id;
          return (
            <Button key={id} variant="ghost" aria-pressed={active} onClick={() => pick(id)}
              className={`scheme-tile relative h-auto min-w-0 flex-col items-stretch gap-2 whitespace-normal rounded-2xl border p-1.5 pb-2 text-left ${active ? "border-transparent bg-card hover:bg-card" : "border-border bg-secondary/40"}`}>
              <span aria-hidden="true" data-swatch={id} className="scheme-preview">
                <Icon className="scheme-preview-icon" />
                <span className="scheme-preview-card"><span className="scheme-preview-line" /><span className="scheme-preview-bar" /></span>
              </span>
              {active && (
                <span aria-hidden="true" className="absolute right-2.5 top-2.5 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm">
                  <Check className="size-3.5" strokeWidth={3} />
                </span>
              )}
              <span className="min-w-0 px-1">
                <span className="block truncate text-[13px] font-semibold leading-tight text-foreground">{label}</span>
                <span className="mt-0.5 block truncate text-[11px] leading-tight text-muted-foreground">{hint}</span>
              </span>
            </Button>
          );
        })}
      </div>
    </section>
  );
}
