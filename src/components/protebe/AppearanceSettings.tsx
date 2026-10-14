import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppearance, type Appearance } from "@/lib/appearance";
import { audio } from "@/lib/sound";

const OPTIONS = [
  { value: "system", label: "Automaticky", icon: Monitor },
  { value: "light", label: "Světlý", icon: Sun },
  { value: "dark", label: "Tmavý", icon: Moon },
] as const;

export function AppearanceSettings() {
  const { appearance, setAppearance } = useAppearance();
  const select = (mode: Appearance) => {
    if (appearance === mode) return;
    audio.haptic("selection");
    setAppearance(mode);
  };

  return (
    <section className="mt-6" aria-labelledby="appearance-title">
      <h2 id="appearance-title" className="mb-3 text-base font-semibold">Vzhled</h2>
      <div role="group" aria-label="Vzhled aplikace" className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-secondary/65 p-1">
        {OPTIONS.map(({ value, label, icon: Icon }) => (
          <Button key={value} variant="ghost" aria-pressed={appearance === value} onClick={() => select(value)}
            className={`h-16 min-w-0 flex-col gap-1 rounded-lg px-1 text-xs ${appearance === value ? "bg-card text-foreground shadow-sm hover:bg-card" : "text-muted-foreground"}`}>
            <Icon className="size-5" /><span>{label}</span>
          </Button>
        ))}
      </div>
    </section>
  );
}