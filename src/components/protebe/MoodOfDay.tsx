import type { PartnerId, PartnerInfo } from "@/lib/couple";
import { MOODS, isToday, useSetMood, type MoodId, type MoodRow } from "@/lib/mood";
import { pushToPartner } from "@/lib/push";
import { audio } from "@/lib/sound";
import { Button } from "@/components/ui/button";
import { Check, Loader2 } from "lucide-react";
import { useState } from "react";

export function MoodOfDay({ me, partners, moods }: {
  me: PartnerId;
  partners: Record<PartnerId, PartnerInfo>;
  moods: MoodRow[];
}) {
  const setMood = useSetMood();
  const [error, setError] = useState<string | null>(null);
  const other: PartnerId = me === "frantisek" ? "michaela" : "frantisek";
  const today = (p: PartnerId) => {
    const row = moods.find((r) => r.partner === p);
    return row && isToday(row.updated_at) && MOODS[row.mood] ? row.mood : null;
  };
  const mine = today(me);
  const theirs = today(other);

  const pick = (mood: MoodId) => {
    if (mood === mine || setMood.isPending) return;
    setError(null);
    audio.haptic("selection");
    setMood.mutate({ partner: me, mood }, {
      onSuccess: () => {
        audio.haptic("success");
        pushToPartner(
      me,
      `${partners[me].name} se dnes cítí ${MOODS[mood].label.toLowerCase()} ${MOODS[mood].emoji}`,
      "Otevři aplikaci a dej vědět, jak se máš ty",
      "mood",
        );
      },
      onError: () => { audio.haptic("error"); setError("Náladu se nepodařilo uložit. Zkus to znovu."); },
    });
  };

  return (
    <section className="card-soft rounded-2xl p-4" aria-labelledby="mood-title">
      <div className="flex items-center justify-between gap-3">
        <div><p className="editorial-label">Jak se dnes máme</p><h2 id="mood-title" className="mt-1 font-serif text-2xl italic">Stav dne</h2></div>
        <p className="max-w-[55%] text-right text-xs text-muted-foreground">
          {partners[other].name}:{" "}
          {theirs ? `${MOODS[theirs].emoji} ${MOODS[theirs].label}` : "zatím nenastaveno"}
        </p>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {(Object.keys(MOODS) as MoodId[]).map((id) => (
          <Button
            variant="ghost"
            key={id}
            type="button"
            onClick={() => pick(id)}
            aria-pressed={mine === id}
            disabled={setMood.isPending}
            className={`relative flex h-20 min-w-0 flex-col items-center justify-center gap-2 rounded-xl border px-1 text-xs transition-colors active:scale-95 ${
              mine === id
                ? "border-primary bg-primary/20 text-foreground"
                : "border-border bg-background/30 text-muted-foreground hover:bg-secondary/60"
            }`}
          >
            <span className="text-2xl leading-none">{MOODS[id].emoji}</span>
            {MOODS[id].label}
            {mine === id && (setMood.isPending ? <Loader2 className="absolute right-1.5 top-1.5 !size-3 animate-spin text-primary" /> : <Check className="absolute right-1.5 top-1.5 !size-3 text-primary" />)}
          </Button>
        ))}
      </div>
      {error && <p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}
    </section>
  );
}
