import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EyeOff, Hand, Sparkles, RotateCcw, Pencil, Check, Loader2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { audio } from "@/lib/sound";
import { supabase } from "@/integrations/supabase/client";
import { pushToPartner } from "@/lib/push";
import type { PartnerId, PartnerInfo } from "@/lib/couple";

type ListKey = "actions" | "places" | "positions" | "moods";
type Lists = Record<ListKey, string[]>;

const DEFAULTS: Lists = {
  actions: ["Polib", "Olízni", "Pomasíruj", "Pohlaď", "Kousni jemně", "Fouknu na", "Lechtej", "Políbej pomalu"],
  places: ["krk", "ústa", "ucho", "záda", "zadeček", "stehna", "bříško", "prsa", "ruce", "kde chceš ty"],
  positions: ["Zezadu", "Ona nahoře", "On nahoře", "Na lžičky", "Vsedě v objetí", "Ve stoje", "Na boku", "Překvapení – vyber ty"],
  moods: ["pomalu", "s očima zavřenýma", "na 1 minutu", "bez rukou", "šeptem", "ve tmě", "s pusinkou navíc"],
};

const LIST_LABELS: Record<ListKey, string> = {
  actions: "Co dělat (doteky)",
  places: "Kam (doteky)",
  positions: "Polohy",
  moods: "Jak (nálada)",
};

const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)] ?? "";

type Mode = "touch" | "position";

// Pip positions on a 3×3 grid (1-9, row-major)
const PIPS: Record<number, number[]> = {
  1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9],
};
// Cube rotation that brings face n to the front
const FACE_ROT: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 }, 2: { x: 0, y: -90 }, 3: { x: -90, y: 0 }, 4: { x: 90, y: 0 }, 5: { x: 0, y: 90 }, 6: { x: 0, y: 180 },
};

function Face({ n }: { n: number }) {
  return (
    <div className={`dice-face dice-face-${n}`}>
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className={PIPS[n]?.includes(i + 1) ? "dice-pip" : ""} />
      ))}
    </div>
  );
}

function useDiceLists() {
  return useQuery({
    queryKey: ["dice-lists"],
    queryFn: async (): Promise<Lists> => {
      const { data, error } = await supabase.from("dice_lists").select("key, items");
      if (error) throw error;
      const lists: Lists = { ...DEFAULTS } as Lists;
      for (const row of data ?? []) {
        const k = row.key as ListKey;
        if (k in DEFAULTS && Array.isArray(row.items) && row.items.length > 0) {
          const items = row.items.filter((i): i is string => typeof i === "string" && i.trim().length > 0);
          if (items.length > 0) lists[k] = items;
        }
      }
      return lists;
    },
  });
}

export function LoveDice({ me, partners }: { me: PartnerId; partners: Record<PartnerId, PartnerInfo> }) {
  const reduce = useReducedMotion();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [mode, setMode] = useState<Mode>("touch");
  const [rolling, setRolling] = useState(false);
  const [rot, setRot] = useState({ x: -20, y: 30 });
  const [result, setResult] = useState<string[] | null>(null);
  const [drafts, setDrafts] = useState<Record<ListKey, string>>({ actions: "", places: "", positions: "", moods: "" });

  const { data: lists, isPending: listsPending, isError: listsError, refetch: reloadLists } = useDiceLists();
  const L: Lists = lists ?? ({ ...DEFAULTS } as Lists);

  // Realtime: partner's edits appear immediately
  useEffect(() => {
    const channel = supabase
      .channel(`dice-lists-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "dice_lists" }, () => {
        queryClient.invalidateQueries({ queryKey: ["dice-lists"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const saveLists = useMutation({
    mutationFn: async (next: Lists) => {
      const rows = (Object.keys(next) as ListKey[]).map((key) => ({ key, items: next[key], updated_at: new Date().toISOString() }));
      const { error } = await supabase.from("dice_lists").upsert(rows);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dice-lists"] });
      audio.haptic("success");
      setEditing(false);
    },
    onError: () => audio.haptic("error"),
  });

  const startEditing = () => {
    audio.haptic("selection");
    setDrafts({
      actions: L.actions.join("\n"),
      places: L.places.join("\n"),
      positions: L.positions.join("\n"),
      moods: L.moods.join("\n"),
    });
    setEditing(true);
  };

  const saveEditing = () => {
    const next: Lists = { ...L };
    for (const k of Object.keys(drafts) as ListKey[]) {
      const items = drafts[k].split("\n").map((s) => s.trim()).filter(Boolean);
      if (items.length > 0) next[k] = items;
    }
    saveLists.mutate(next);
  };

  const throwDice = () => {
    if (rolling || listsPending || listsError) return;
    const who: PartnerId = Math.random() < 0.5 ? me : me === "frantisek" ? "michaela" : "frantisek";
    const face = 1 + Math.floor(Math.random() * 6);
    const target = FACE_ROT[face];
    if (!target) return;
    const spins = reduce ? 0 : 2 + Math.floor(Math.random() * 2);
    audio.haptic("light");
    setRolling(true);
    setResult(null);
    setRot((r) => ({
      x: Math.ceil(r.x / 360) * 360 + spins * 360 + target.x - 12,
      y: Math.ceil(r.y / 360) * 360 + spins * 360 + target.y + 14,
    }));
    setTimeout(() => {
      const rolled =
        mode === "touch"
          ? [partners[who].name, pick(L.actions), pick(L.places), pick(L.moods)]
          : [pick(L.positions), pick(L.moods)];
      setResult(rolled);
      setRolling(false);
      audio.haptic("success");
      audio.playChime();
      const text =
        mode === "touch"
          ? `${rolled[0]}: ${rolled[1]} · ${rolled[2]} · ${rolled[3]}`
          : `${rolled[0]} · ${rolled[1]}`;
      pushToPartner(me, `🎲 Kostky lásky — hodil/a ${partners[me].name}`, text, "dice");
    }, reduce ? 150 : 1100);
  };

  if (!open) {
    return (
      <section className="card-soft relative overflow-hidden rounded-2xl p-5">
        <div className="dice-glow pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative flex items-center gap-4">
          <div className="dice-stage shrink-0 scale-[0.6]" aria-hidden>
            <div className="dice-cube" style={{ transform: "rotateX(-22deg) rotateY(32deg)" }}>
              {[1, 2, 3, 4, 5, 6].map((n) => <Face key={n} n={n} />)}
            </div>
          </div>
          <div className="min-w-0">
            <p className="editorial-label">Jen pro nás · 18+</p>
            <h3 className="mt-1 text-lg font-semibold">Kostky lásky</h3>
            <p className="mt-0.5 text-sm text-muted-foreground">Hravé kostky pro společné večery. Obsah je skrytý.</p>
          </div>
        </div>
        <Button className="relative mt-4 w-full" variant="secondary" onClick={() => { audio.haptic("selection"); setOpen(true); }}>
          Otevřít
        </Button>
      </section>
    );
  }

  return (
    <section className="card-soft relative overflow-hidden rounded-2xl p-5">
      <div className="dice-glow pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative flex items-center justify-between">
        <p className="editorial-label">Kostky lásky · 18+</p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={editing ? "Zavřít úpravy" : "Upravit texty"}
            disabled={listsPending || listsError || rolling}
            onClick={() => (editing ? (audio.haptic("selection"), setEditing(false)) : startEditing())}
            className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Skrýt"
            onClick={() => { audio.haptic("selection"); setOpen(false); setResult(null); setEditing(false); }}
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary"
          >
            <EyeOff className="h-4 w-4" />
          </button>
        </div>
      </div>

      {listsPending && <p role="status" className="relative mt-3 text-sm text-muted-foreground">Načítám vaše texty…</p>}
      {listsError && <div role="alert" className="relative mt-3 text-sm text-destructive">Vaše texty se nepodařilo načíst. <Button variant="outline" size="sm" onClick={() => void reloadLists()}>Zkusit znovu</Button></div>}

      {editing ? (
        <div className="relative mt-3 space-y-4">
          <p className="text-sm text-muted-foreground">
            Vlastní texty kostek — jedna možnost na řádek. Uloží se pro vás oba.
          </p>
          {(Object.keys(LIST_LABELS) as ListKey[]).map((k) => (
            <label key={k} className="block">
              <span className="text-xs font-medium text-muted-foreground">{LIST_LABELS[k]}</span>
              <textarea
                value={drafts[k]}
                onChange={(e) => setDrafts((d) => ({ ...d, [k]: e.target.value }))}
                rows={5}
                className="mt-1 w-full rounded-xl border border-border/60 bg-card/70 p-3 text-sm leading-relaxed outline-none backdrop-blur focus:border-primary/50"
              />
            </label>
          ))}
          {saveLists.isError && (
            <p role="alert" className="text-sm text-destructive">Nepodařilo se uložit. Zkuste to znovu.</p>
          )}
          <Button className="w-full gap-2" size="lg" onClick={saveEditing} disabled={saveLists.isPending}>
            {saveLists.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Uložit texty
          </Button>
        </div>
      ) : (
        <>
          <div role="tablist" className="relative mt-2 grid grid-cols-2 gap-1 rounded-full bg-secondary p-1">
            {(["touch", "position"] as Mode[]).map((m) => {
              const active = mode === m;
              return (
                <button
                  key={m}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  disabled={rolling}
                  onClick={() => { audio.haptic("selection"); setMode(m); setResult(null); }}
                  className="relative flex h-10 items-center justify-center gap-1.5 rounded-full text-sm font-medium"
                >
                  {active && (
                    <motion.span layoutId="dice-mode" className="absolute inset-0 rounded-full bg-card shadow-sm" transition={{ type: "spring", stiffness: 400, damping: 34 }} />
                  )}
                  <span className={`relative flex items-center gap-1.5 ${active ? "text-foreground" : "text-muted-foreground"}`}>
                    {m === "touch" ? <Hand className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                    {m === "touch" ? "Doteky" : "Polohy"}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={throwDice}
            aria-label="Hodit kostkou"
            disabled={rolling || listsPending || listsError}
            className="dice-stage relative mx-auto mt-6 flex flex-col items-center"
          >
            <motion.div
              animate={rolling && !reduce ? { y: [0, -46, 0, -10, 0] } : { y: 0 }}
              transition={{ duration: 1.1, times: [0, 0.35, 0.7, 0.85, 1], ease: "easeOut" }}
            >
              <motion.div
                className="dice-cube"
                animate={{ rotateX: rot.x, rotateY: rot.y }}
                transition={{ duration: reduce ? 0.15 : 1.1, ease: [0.2, 0.8, 0.25, 1] }}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => <Face key={n} n={n} />)}
              </motion.div>
            </motion.div>
            <motion.div
              className="dice-shadow mt-5"
              animate={rolling && !reduce ? { scale: [1, 0.55, 1, 0.85, 1], opacity: [0.9, 0.4, 0.9, 0.7, 0.9] } : { scale: 1, opacity: 0.9 }}
              transition={{ duration: 1.1, times: [0, 0.35, 0.7, 0.85, 1] }}
            />
          </button>

          <div className="relative mt-4 flex min-h-32 items-center justify-center" aria-live="polite">
            <AnimatePresence mode="wait">
              {result ? (
                <motion.div
                  key={result.join("|")}
                  initial={{ opacity: 0, y: 10, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                  className="w-full rounded-2xl border border-border/60 bg-card/70 p-4 text-center backdrop-blur"
                >
                  {mode === "touch" ? (
                    <>
                      <p className="text-xs font-medium text-muted-foreground">Na řadě je <span className="text-primary">{result[0]}</span></p>
                      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                        <span className="rounded-full bg-primary/12 px-3 py-1.5 text-lg font-semibold text-primary">{result[1]}</span>
                        <span className="rounded-full bg-secondary px-3 py-1.5 text-lg font-semibold">{result[2]}</span>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">{result[3]}</p>
                    </>
                  ) : (
                    <>
                      <p className="text-xl font-semibold">{result[0]}</p>
                      <p className="mt-1.5 inline-block rounded-full bg-secondary px-3 py-1 text-sm text-muted-foreground">{result[1]}</p>
                    </>
                  )}
                </motion.div>
              ) : (
                <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-sm text-muted-foreground">
                  {rolling ? "Kostka se kutálí…" : "Ťukněte na kostku nebo na tlačítko"}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <Button className="relative mt-2 w-full gap-2" size="lg" onClick={throwDice} disabled={rolling || listsPending || listsError}>
            <RotateCcw className={`h-4 w-4 ${rolling && !reduce ? "animate-spin" : ""}`} />
            {result ? "Hodit znovu" : "Hodit kostkou"}
          </Button>
          <p className="relative mt-2 text-center text-[11px] text-muted-foreground">Vždy jen to, co je oběma příjemné. Kdykoli můžete přehodit.</p>
        </>
      )}
    </section>
  );
}
