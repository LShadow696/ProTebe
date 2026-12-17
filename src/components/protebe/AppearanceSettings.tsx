import { Check, Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppearance, type Appearance, type ColorScheme } from "@/lib/appearance";
import { COLOR_SCHEMES, schemeInfo } from "@/lib/color-schemes";
import { audio } from "@/lib/sound";

const OPTIONS = [
  { value: "system", label: "Automaticky", icon: Monitor },
  { value: "light", label: "Světlý", icon: Sun },
  { value: "dark", label: "Tmavý", icon: Moon },
] as const;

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

      <h3 id="scheme-title" className="mb-3 mt-6 text-base font-semibold">Barevné schéma</h3>
      <div role="group" aria-labelledby="scheme-title" className="grid grid-cols-2 gap-2">
        {COLOR_SCHEMES.map(({ id, label, hint }) => (
          <Button key={id} variant="ghost" aria-pressed={scheme === id} onClick={() => pick(id)}
            className={`h-auto min-w-0 justify-start gap-3 rounded-xl border p-2 text-left ${scheme === id ? "border-primary bg-card shadow-sm hover:bg-card" : "border-border"}`}>
            <span aria-hidden="true" data-swatch={id} className="scheme-swatch grid size-11 shrink-0 place-items-center rounded-lg border border-border">
              {scheme === id && <Check className="scheme-swatch-check size-5" />}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-foreground">{label}</span>
              <span className="block truncate text-xs text-muted-foreground">{hint}</span>
            </span>
          </Button>
        ))}
      </div>
    </section>
  );
}
