import { useState } from "react";
import { motion } from "motion/react";
import { Dices, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { audio } from "@/lib/sound";
import type { PartnerId, PartnerInfo } from "@/lib/couple";

const ACTIONS = ["Polib", "Olízni", "Pomasíruj", "Pohlaď", "Kousni jemně", "Fouknu na", "Lechtej", "Políbej pomalu"];
const PLACES = ["krk", "ústa", "ucho", "záda", "zadeček", "stehna", "bříško", "prsa", "ruce", "kde chceš ty"];
const POSITIONS = ["Zezadu", "Ona nahoře", "On nahoře", "Na lžičky", "Vsedě v objetí", "Ve stoje", "Na boku", "Překvapení – vyber ty"];
const MOODS = ["pomalu", "s očima zavřenýma", "na 1 minutu", "bez rukou", "šeptem", "ve tmě", "s pusinkou navíc"];

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]!;

type Mode = "touch" | "position";

export function LoveDice({ me, partners }: { me: PartnerId; partners: Record<PartnerId, PartnerInfo> }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("touch");
  const [roll, setRoll] = useState(0);
  const [result, setResult] = useState<string[] | null>(null);

  const throwDice = () => {
    const who: PartnerId = Math.random() < 0.5 ? me : me === "frantisek" ? "michaela" : "frantisek";
    audio.haptic("success");
    setRoll((r) => r + 1);
    setResult(null);
    setTimeout(() => {
      setResult(
        mode === "touch"
          ? [partners[who].name, pick(ACTIONS), pick(PLACES), pick(MOODS)]
          : [pick(POSITIONS), pick(MOODS)],
      );
      audio.playChime();
    }, 650);
  };

  if (!open) {
    return (
      <section className="card-soft rounded-2xl p-5">
        <p className="editorial-label">Jen pro nás · 18+</p>
        <h3 className="mt-1 text-lg font-semibold">Kostky lásky 🎲</h3>
        <p className="mt-1 text-sm text-muted-foreground">Hravé kostky pro společné večery. Obsah je skrytý.</p>
        <Button className="mt-3 w-full" variant="secondary" onClick={() => { audio.haptic("selection"); setOpen(true); }}>
          Otevřít
        </Button>
      </section>
    );
  }

  return (
    <section className="card-soft rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <p className="editorial-label">Kostky lásky · 18+</p>
        <button type="button" aria-label="Skrýt" onClick={() => { setOpen(false); setResult(null); }} className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground">
          <EyeOff className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {(["touch", "position"] as Mode[]).map((m) => (
          <Button key={m} variant={mode === m ? "default" : "outline"} onClick={() => { audio.haptic("selection"); setMode(m); setResult(null); }}>
            {m === "touch" ? "Doteky" : "Polohy"}
          </Button>
        ))}
      </div>
      <div className="mt-4 flex min-h-36 flex-col items-center justify-center text-center">
        <motion.div
          key={roll}
          initial={{ rotate: 0, scale: 1 }}
          animate={roll ? { rotate: [0, 200, 400, 720], scale: [1, 1.2, 0.9, 1] } : {}}
          transition={{ duration: 0.65, ease: "easeOut" }}
          className="text-primary"
        >
          <Dices className="h-12 w-12" />
        </motion.div>
        {result && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-3 space-y-1">
            {mode === "touch" ? (
              <>
                <p className="text-xs text-muted-foreground">Na řadě: {result[0]}</p>
                <p className="text-xl font-semibold">{result[1]} · {result[2]}</p>
                <p className="text-sm text-muted-foreground">{result[3]}</p>
              </>
            ) : (
              <>
                <p className="text-xl font-semibold">{result[0]}</p>
                <p className="text-sm text-muted-foreground">{result[1]}</p>
              </>
            )}
          </motion.div>
        )}
      </div>
      <Button className="mt-2 w-full" size="lg" onClick={throwDice}>
        Hodit kostkou
      </Button>
      <p className="mt-2 text-center text-[11px] text-muted-foreground">Vždy jen to, co je oběma příjemné. Kdykoli můžete přehodit.</p>
    </section>
  );
}
