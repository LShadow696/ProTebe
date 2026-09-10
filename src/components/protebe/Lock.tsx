import { useState } from "react";
import { motion } from "motion/react";
import { Heart, Loader2 } from "lucide-react";
import { unlockWithCode } from "@/lib/couple";
import { audio } from "@/lib/sound";

export function Lock() {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setError(false);
    const result = await unlockWithCode(code);
    setBusy(false);
    if (result.ok) {
      audio.playChime();
      audio.haptic(40);
    } else {
      setError(true);
      audio.haptic([60, 40, 60]);
    }
  };

  return (
    <main className="relative flex min-h-[100dvh] flex-col items-center justify-center px-6">
      <div className="glow-top pointer-events-none fixed inset-0 -z-10" />
      <div className="glow-bottom pointer-events-none fixed inset-0 -z-10" />

      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="card-soft w-full max-w-sm rounded-2xl p-8 text-center"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold/25 bg-secondary/35">
          <Heart className="h-6 w-6 fill-primary/30 text-primary" />
        </div>
        <h1 className="mt-5 font-serif text-4xl italic">Pro Tebe</h1>
        <p className="editorial-label mt-2">Jen pro náš vztah</p>
        <p className="mt-5 text-xs text-muted-foreground">
          Naše soukromá aplikace. Zadej náš tajný kód.
        </p>

        <input
          type="password"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoComplete="current-password"
          inputMode="text"
          placeholder="tajný kód"
          className="mt-6 w-full rounded-xl border border-input bg-secondary/40 px-4 py-3.5 text-center text-base outline-none focus:ring-2 focus:ring-ring"
        />

        {error && (
          <p className="mt-3 text-xs text-destructive">Tento kód nesedí, zkus to znovu.</p>
        )}

        <button
          type="submit"
          disabled={busy || !code.trim()}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-4 text-xs font-semibold uppercase text-primary-foreground active:scale-95 disabled:opacity-50"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Odemknout
        </button>

        <p className="mt-4 text-[11px] text-muted-foreground">
          Kód stačí zadat jednou, telefon si ho zapamatuje.
        </p>
      </motion.form>
    </main>
  );
}
