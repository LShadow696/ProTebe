import { useState } from "react";
import { motion } from "motion/react";
import { Heart, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { unlockWithCode, type PartnerId } from "@/lib/couple";
import { audio } from "@/lib/sound";

export function Lock() {
  const [code, setCode] = useState("");
  const [who, setWho] = useState<PartnerId | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !who || busy) return;
    setBusy(true);
    setError(null);
    try {
    const result = await unlockWithCode(code, who);
    if (result.ok) {
      audio.playChime();
      audio.haptic(40);
    } else {
      setError(result.message === "Invalid login credentials" ? "Tento kód nesedí, zkus to znovu." : "Přihlášení teď není dostupné. Zkontroluj připojení a zkus to znovu.");
      audio.haptic([60, 40, 60]);
    }
    } catch {
      setError("Nepodařilo se spojit s aplikací. Zkontroluj připojení a zkus to znovu.");
      audio.haptic("error");
    } finally { setBusy(false); }
  };

  return (
    <main className="relative flex min-h-[100dvh] flex-col overflow-hidden px-6">
      <div className="glow-top pointer-events-none fixed inset-0 -z-10" />
      <div className="glow-bottom pointer-events-none fixed inset-0 -z-10" />

      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto flex min-h-[100dvh] w-full max-w-sm flex-col pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(5rem,env(safe-area-inset-top))]"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/25 bg-primary/15 shadow-[0_18px_55px_-22px_var(--primary)]">
          <Heart className="h-7 w-7 fill-primary/35 text-primary" />
        </div>
        <div className="mt-7 text-center">
          <p className="editorial-label">Jen pro náš vztah</p>
          <h1 className="mt-3 font-serif text-5xl leading-none">Pro Tebe</h1>
          <p className="mx-auto mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
            Bezpečný prostor pro naše chvíle, vzkazy a společný příběh.
          </p>
        </div>

        <div className="cosmic-surface mt-12 rounded-2xl p-5">
          <p className="editorial-label ml-1 text-left">Kdo jsi?</p>
          <div role="radiogroup" aria-label="Kdo jsi?" className="mt-3 grid grid-cols-2 gap-2">
            {([["frantisek", "František"], ["michaela", "Michaela"]] as const).map(([id, label]) => (
              <Button key={id} type="button" role="radio" aria-checked={who === id} variant={who === id ? "default" : "outline"} onClick={() => setWho(id)} className="h-12 rounded-xl">
                {label}
              </Button>
            ))}
          </div>
          <label htmlFor="secret-code" className="editorial-label ml-1 mt-5 block text-left">Tvůj kód</label>
          <input
            id="secret-code"
            type="password"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoComplete="current-password"
            inputMode="text"
            placeholder="Zadej svůj kód"
            className="mt-3 h-14 w-full rounded-xl border border-input bg-background/35 px-5 text-center text-base outline-none transition-shadow placeholder:text-muted-foreground/55 focus:ring-2 focus:ring-ring"
          />

          {error && <p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}

          <Button type="submit" disabled={busy || !who || !code.trim()} className="cosmic-button mt-4 h-14 w-full rounded-xl text-sm font-semibold">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Odemknout
          </Button>
        </div>

        <p className="mt-auto pt-8 text-center text-[11px] text-muted-foreground">
          Kód stačí zadat jednou. Telefon si ho bezpečně zapamatuje.
        </p>
      </motion.form>
    </main>
  );
}
