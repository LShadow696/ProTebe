import type { PartnerId, PartnerInfo } from "@/lib/couple";
import { MOODS, isToday, useSetMood, type MoodId, type MoodRow } from "@/lib/mood";
import { pushToPartner } from "@/lib/push";
import { audio } from "@/lib/sound";

export function MoodOfDay({ me, partners, moods }: {
  me: PartnerId;
  partners: Record<PartnerId, PartnerInfo>;
  moods: MoodRow[];
}) {
  const setMood = useSetMood();
  const other: PartnerId = me === "frantisek" ? "michaela" : "frantisek";
  const today = (p: PartnerId) => {
    const row = moods.find((r) => r.partner === p);
    return row && isToday(row.updated_at) && MOODS[row.mood] ? row.mood : null;
  };
  const mine = today(me);
  const theirs = today(other);

  const pick = (mood: MoodId) => {
    if (mood === mine) return;
    audio.haptic(20);
    setMood.mutate({ partner: me, mood });
    pushToPartner(
      me,
      `${partners[me].name} se dnes cítí ${MOODS[mood].label.toLowerCase()} ${MOODS[mood].emoji}`,
      "Otevři aplikaci a dej vědět, jak se máš ty",
      "mood",
    );
  };

  return (
    <section className="card-soft rounded-2xl p-4" aria-labelledby="mood-title">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="mood-title" className="font-serif text-xl italic">Stav dne</h2>
        <p className="truncate text-xs text-muted-foreground">
          {partners[other].name}:{" "}
          {theirs ? `${MOODS[theirs].emoji} ${MOODS[theirs].label}` : "zatím nenastaveno"}
        </p>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {(Object.keys(MOODS) as MoodId[]).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => pick(id)}
            aria-pressed={mine === id}
            className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border text-xs transition-colors active:scale-95 ${
              mine === id
                ? "border-primary bg-primary/20 text-foreground"
                : "border-border bg-background/30 text-muted-foreground"
            }`}
          >
            <span className="text-2xl leading-none">{MOODS[id].emoji}</span>
            {MOODS[id].label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">
        Barvy celé aplikace se řídí tvou dnešní náladou.
      </p>
    </section>
  );
}
