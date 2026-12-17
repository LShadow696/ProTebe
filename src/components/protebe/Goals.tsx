import { useState } from "react";
import { Loader2, Minus, Plus, Target, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PartnerId, PartnerInfo } from "@/lib/couple";
import { useGoals, useTableWrite, type Goal } from "@/lib/together";
import { canEdit, goalActions, goalPatch, stepGoal, type GoalAction } from "@/lib/together-rules";
import { audio } from "@/lib/sound";

export function Goals({ me, partners }: { me: PartnerId; partners: Record<PartnerId, PartnerInfo> }) {
  const query = useGoals();
  const { insert, update, remove } = useTableWrite("goals");
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("1");
  const [due, setDue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const goals = query.data ?? [];

  const add = () => {
    const text = title.trim();
    const n = Math.min(1000, Math.max(1, Number.parseInt(target, 10) || 1));
    if (!text || insert.isPending) return;
    setError(null);
    insert.mutate(
      { title: text, author: me, target: n, progress: 0, due_date: due || null, notice: { me, title: `🎯 ${partners[me].name} přidal/a společný cíl`, body: text, tag: "goal" } },
      {
        onSuccess: (r) => { audio.haptic("success"); if (r.queued) setError("Cíl je uložený v telefonu a odešle se po připojení."); setTitle(""); setTarget("1"); setDue(""); },
        onError: () => setError("Cíl se nepodařilo uložit."),
      },
    );
  };

  const other: PartnerId = me === "frantisek" ? "michaela" : "frantisek";
  const save = (g: Goal, patch: Record<string, unknown>, notice?: { title: string }) => {
    update.mutate(
      { id: g.id, patch, ...(notice ? { notice: { me, title: notice.title, body: g.title, tag: "goal" } } : {}) },
      { onError: () => setError("Postup se nepodařilo uložit.") },
    );
  };
  const act = (g: Goal, action: GoalAction) => {
    const patch = goalPatch(g, me, action);
    if (!patch) return;
    const finished = "done_at" in patch && !!patch.done_at;
    audio.haptic(finished ? "success" : "selection");
    save(g, patch, finished ? { title: "🎉 Cíl splněn!" } : action === "report" ? { title: `🎯 ${partners[me].name} hlásí krok k cíli` } : undefined);
  };
  const stepBack = (g: Goal) => {
    if (g.progress === 0) return;
    audio.haptic("selection");
    save(g, stepGoal(g, -1));
  };

  return (
    <section className="space-y-3 pt-4" aria-labelledby="goals-title">
      <div>
        <p className="editorial-label">Společné cíle</p>
        <h2 id="goals-title" className="mt-1 font-serif text-2xl">Kam spolu míříme</h2>
      </div>
      <div className="card-soft space-y-3 rounded-2xl p-4">
        <label htmlFor="goal-title" className="text-xs font-medium text-muted-foreground">Nový cíl</label>
        <input id="goal-title" value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="Třeba 5 společných výletů" className="h-12 w-full rounded-xl border border-input bg-background/35 px-4 text-base outline-none focus:ring-2 focus:ring-ring" />
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-muted-foreground">Kolikrát
            <input type="number" inputMode="numeric" min={1} max={1000} value={target} onChange={(e) => setTarget(e.target.value)} className="mt-1 h-12 w-full rounded-xl border border-input bg-background/35 px-4 text-base text-foreground outline-none focus:ring-2 focus:ring-ring" />
          </label>
          <label className="text-xs text-muted-foreground">Do kdy (nepovinné)
            <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className="mt-1 h-12 w-full rounded-xl border border-input bg-background/35 px-3 text-base text-foreground outline-none focus:ring-2 focus:ring-ring" />
          </label>
        </div>
        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
        <Button type="button" onClick={add} disabled={insert.isPending || !title.trim()} className="h-12 w-full rounded-xl">
          {insert.isPending ? <Loader2 className="animate-spin" /> : <Plus />} Přidat cíl
        </Button>
      </div>
      {query.isError && <p className="text-xs text-destructive">Cíle se nepodařilo načíst.</p>}
      {goals.length === 0 && !query.isLoading ? (
        <p className="card-soft rounded-2xl p-5 text-center text-xs text-muted-foreground"><Target className="mx-auto mb-2 h-6 w-6 text-primary" />Zatím žádný společný cíl.</p>
      ) : (
        <div className="space-y-2">
          {goals.map((g) => {
            const pct = Math.round((g.progress / g.target) * 100);
            const actions = goalActions(g, me);
            return (
              <article key={g.id} className={`glass rounded-2xl p-3 ${g.done_at ? "opacity-70" : ""}`}>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium">{g.done_at ? "🎉 " : ""}{g.title}</p>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      {g.progress} z {g.target} · od {partners[g.author].name}{g.due_date ? ` · do ${new Date(g.due_date).toLocaleDateString("cs-CZ")}` : ""}
                    </p>
                  </div>
                  {canEdit(g, me) && (
                    <Button variant="ghost" size="icon" aria-label="Smazat cíl" className="h-11 w-11 shrink-0 text-muted-foreground" disabled={remove.isPending}
                      onClick={() => { if (window.confirm("Opravdu smazat tento cíl?")) remove.mutate(g.id, { onError: () => setError("Cíl se nepodařilo smazat.") }); }}>
                      <Trash2 />
                    </Button>
                  )}
                </div>
                <div className="mt-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
                  <Button variant="outline" size="icon" aria-label="Ubrat postup" className="h-11 w-11" disabled={g.progress === 0 || g.id.startsWith("temp-")} onClick={() => stepBack(g)}><Minus /></Button>
                  <div className="h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={g.target} aria-valuenow={g.progress} aria-label={g.title}>
                    <div className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out" style={{ width: `${pct}%` }} />
                  </div>
                  <Button variant="outline" size="icon" aria-label="Nahlásit další krok" className="h-11 w-11" disabled={!actions.includes("report") || g.id.startsWith("temp-")} onClick={() => act(g, "report")}><Plus /></Button>
                </div>
                {actions.includes("withdraw") && (
                  <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                    <p role="status" className="min-w-0 text-xs text-muted-foreground">Další krok čeká, až ho potvrdí {partners[other].name}.</p>
                    <Button variant="ghost" className="h-11 shrink-0" onClick={() => act(g, "withdraw")}>Vzít zpět</Button>
                  </div>
                )}
                {actions.includes("confirm") && (
                  <div className="mt-2 space-y-2">
                    <p role="status" className="text-xs text-muted-foreground">{partners[other].name} hlásí další krok. Započítá se, až ho potvrdíš.</p>
                    <div className="grid grid-cols-2 gap-2">
                      <Button className="h-11" onClick={() => act(g, "confirm")}>Potvrdit krok</Button>
                      <Button variant="outline" className="h-11" onClick={() => act(g, "decline")}>Odmítnout</Button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
