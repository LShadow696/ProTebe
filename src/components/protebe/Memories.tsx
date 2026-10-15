import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, History } from "lucide-react";
import { useSignedUrls, type Moment } from "@/lib/couple";
import { audio } from "@/lib/sound";

const MILESTONES: { days: number; label: string }[] = [
  { days: 7, label: "Před týdnem" },
  { days: 14, label: "Před dvěma týdny" },
  { days: 30, label: "Před měsícem" },
  { days: 90, label: "Před třemi měsíci" },
  { days: 182, label: "Před půl rokem" },
  { days: 365, label: "Před rokem" },
  { days: 730, label: "Před dvěma lety" },
];

const DAY = 86400000;
const dayKey = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Prague" });

interface Memory {
  moment: Moment;
  label: string;
}

export function Memories({ moments }: { moments: Moment[] }) {
  const memories = useMemo<Memory[]>(() => {
    const now = Date.now();
    const out: Memory[] = [];
    const used = new Set<string>();
    for (const m of MILESTONES) {
      // tolerance ±1 day for short milestones, ±3 for longer
      const tol = m.days >= 90 ? 3 : m.days >= 30 ? 2 : 0;
      const targets = new Set<string>();
      for (let t = -tol; t <= tol; t++) targets.add(dayKey(new Date(now - (m.days + t) * DAY)));
      const hits = moments.filter((x) => targets.has(dayKey(new Date(x.created_at))) && !used.has(x.id));
      hits.sort((a, b) => Number(b.favorite) - Number(a.favorite));
      const pick = hits[0];
      if (pick) {
        used.add(pick.id);
        out.push({ moment: pick, label: m.label });
      }
    }
    return out;
  }, [moments]);

  const [i, setI] = useState(0);
  const urls = useSignedUrls(memories.map((m) => m.moment.storage_path));
  if (memories.length === 0) {
    return (
      <section className="card-soft rounded-2xl p-5">
        <p className="editorial-label flex items-center gap-1.5">
          <History className="h-3.5 w-3.5" /> Vzpomínky
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Dnes tu žádná vzpomínka není. Až budete přidávat Momenty, připomenu vám je za týden,
          měsíc i za rok.
        </p>
      </section>
    );
  }
  const idx = i % memories.length;
  const cur = memories[idx]!;
  const url = urls.data?.[cur.moment.storage_path];
  const go = (d: number) => {
    audio.haptic("selection");
    setI((v) => (v + d + memories.length) % memories.length);
  };

  return (
    <section className="card-soft overflow-hidden rounded-2xl">
      <div className="relative aspect-[4/3] bg-muted">
        <AnimatePresence mode="wait">
          {url && (
            <motion.img
              key={cur.moment.id}
              src={url}
              alt={cur.moment.caption ?? "Vzpomínka"}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
        </AnimatePresence>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/90 to-transparent p-4">
          <p className="editorial-label flex items-center gap-1.5">
            <History className="h-3.5 w-3.5" /> {cur.label}
          </p>
          {cur.moment.caption && <p className="mt-1 text-sm font-medium">{cur.moment.caption}</p>}
          <p className="text-xs text-muted-foreground">
            {new Date(cur.moment.created_at).toLocaleDateString("cs-CZ", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
            {cur.moment.location ? ` · ${cur.moment.location}` : ""}
          </p>
        </div>
        {memories.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Předchozí vzpomínka"
              onClick={() => go(-1)}
              className="glass absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Další vzpomínka"
              onClick={() => go(1)}
              className="glass absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>
    </section>
  );
}
