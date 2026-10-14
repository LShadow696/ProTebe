import { useState } from "react";
import { Loader2, Lock, Pencil } from "lucide-react";
import type { PartnerId, PartnerInfo } from "@/lib/couple";
import { questionFor, todayKey, useAnswerDaily, useDailyAnswers } from "@/lib/daily-question";
import { pushToPartner } from "@/lib/push";
import { audio } from "@/lib/sound";
import { Button } from "@/components/ui/button";

export function DailyQuestion({ me, partners }: {
  me: PartnerId;
  partners: Record<PartnerId, PartnerInfo>;
}) {
  const other: PartnerId = me === "frantisek" ? "michaela" : "frantisek";
  const day = todayKey();
  const question = questionFor(day);
  const answers = useDailyAnswers(true);
  const save = useAnswerDaily();
  const mine = answers.data?.find((a) => a.day === day && a.partner === me);
  const theirs = answers.data?.find((a) => a.day === day && a.partner === other);
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const showForm = !mine || editing;

  const submit = async () => {
    const text = draft.trim();
    if (!text || save.isPending) return;
    setError(null);
    try {
      await save.mutateAsync({ day, partner: me, answer: text });
      audio.haptic("success");
      if (!mine) {
        pushToPartner(me, `${partners[me].name} odpověděl/a na otázku dne 💭`, question, "daily-question");
      }
      setEditing(false);
    } catch {
      audio.haptic("error");
      setError("Odpověď se nepodařilo uložit. Zkus to znovu.");
    }
  };

  return (
    <section className="card-soft rounded-3xl p-5" aria-labelledby="dq-title">
      <p className="editorial-label">Otázka dne</p>
      <h2 id="dq-title" className="mt-2 text-xl font-semibold leading-snug tracking-tight">{question}</h2>

      {showForm ? (
        <div className="mt-4 space-y-3">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={1000}
            rows={3}
            aria-label="Tvoje odpověď"
            placeholder="Napiš svou odpověď…"
            className="w-full resize-none rounded-2xl border border-input bg-background/60 px-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2">
            {editing && (
              <Button variant="ghost" className="flex-1" onClick={() => setEditing(false)}>Zrušit</Button>
            )}
            <Button className="flex-1 rounded-full" disabled={!draft.trim() || save.isPending} onClick={submit}>
              {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Odeslat
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <Answer name="Ty" text={mine!.answer} action={
            <Button variant="ghost" size="icon" aria-label="Upravit odpověď" onClick={() => { setDraft(mine!.answer); setEditing(true); audio.haptic("selection"); }}>
              <Pencil className="h-4 w-4" />
            </Button>
          } />
          {theirs ? (
            <Answer name={partners[other].name} text={theirs.answer} />
          ) : (
            <p className="text-sm text-muted-foreground">Čekáme na odpověď od {partners[other].name}.</p>
          )}
        </div>
      )}

      {showForm && !mine && theirs && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="h-3.5 w-3.5" /> {partners[other].name} už odpověděl/a — uvidíš to po své odpovědi.
        </p>
      )}
    </section>
  );
}

function Answer({ name, text, action }: { name: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-2xl bg-muted/60 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-muted-foreground">{name}</p>
        <p className="mt-0.5 whitespace-pre-wrap [overflow-wrap:anywhere]">{text}</p>
      </div>
      {action}
    </div>
  );
}
