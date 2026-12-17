import { useState } from "react";
import { CalendarHeart, Check, Loader2, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PartnerId, PartnerInfo } from "@/lib/couple";
import { formatWhen, toLocalInput, usePlanItems, usePlans, useTableWrite } from "@/lib/together";
import { canEdit, isVisibleTo, type Visibility } from "@/lib/together-rules";
import { audio } from "@/lib/sound";
import { VisibilityPicker, revealIso, visibilityBadge } from "./VisibilityPicker";
import { DateIdeaPlanner } from "./DateIdeaPlanner";
import { dateIdeaDraft } from "@/lib/date-idea-rules";

const KIND_LABEL = { wish: "Přání", promise: "Slib", dice: "Kostky", note: "Poznámka" } as const;

export function Plans({ me, partners }: { me: PartnerId; partners: Record<PartnerId, PartnerInfo> }) {
  const plans = usePlans();
  const items = usePlanItems();
  const { insert, update, remove } = useTableWrite("plans");
  const itemWrite = useTableWrite("plan_items");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [when, setWhen] = useState(() => {
    const d = new Date(); d.setHours(20, 0, 0, 0); if (d.getTime() < Date.now()) d.setDate(d.getDate() + 1);
    return toLocalInput(d.toISOString());
  });
  const [visibility, setVisibility] = useState<Visibility>("shared");
  const [revealAt, setRevealAt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showPast, setShowPast] = useState(false);

  const visible = (plans.data ?? []).filter((p) => isVisibleTo(p, me));
  const cutoff = Date.now() - 6 * 3600_000;
  const upcoming = visible.filter((p) => !p.done && new Date(p.starts_at).getTime() >= cutoff);
  const past = visible.filter((p) => p.done || new Date(p.starts_at).getTime() < cutoff).reverse();

  const add = () => {
    const text = title.trim();
    if (!text || !when || insert.isPending) return;
    setError(null);
    const startsAt = new Date(when).toISOString();
    insert.mutate({
      title: text,
      notes: notes.trim() || null,
      starts_at: startsAt,
      author: me,
      visibility,
      reveal_at: revealIso(visibility, revealAt),
      ...(visibility === "shared" ? { notice: { me, title: `📅 Nový plán: ${text}`, body: formatWhen(startsAt), tag: "plan" } } : {}),
    }, {
      onSuccess: (result) => {
        audio.haptic("success");
        if (result.queued) setError("Plán je uložený v telefonu a odešle se po připojení.");
        setTitle(""); setNotes(""); setVisibility("shared"); setRevealAt("");
      },
      onError: () => setError("Plán se nepodařilo uložit."),
    });
  };

  const list = showPast ? past : upcoming;

  return (
    <section className="space-y-3 pt-4" aria-labelledby="plans-title">
      <div>
        <p className="editorial-label">Společné chvíle</p>
        <h2 id="plans-title" className="mt-1 font-serif text-2xl">Naše plány</h2>
      </div>
      <DateIdeaPlanner onChoose={(idea) => {
        if ((title.trim() || notes.trim()) && !window.confirm("Nahradit rozepsaný název a popis plánu tímto nápadem?")) return false;
        const draft = dateIdeaDraft(idea);
        setTitle(draft.title); setNotes(draft.notes);
        document.getElementById("plan-title")?.focus();
        return true;
      }} />
      <div className="card-soft space-y-3 rounded-2xl p-4">
        <label htmlFor="plan-title" className="text-xs font-medium text-muted-foreground">Co plánujete?</label>
        <input id="plan-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Třeba večer jen pro nás" className="h-12 w-full rounded-xl border border-input bg-background/35 px-4 text-base outline-none focus:ring-2 focus:ring-ring" />
        <label htmlFor="plan-when" className="block text-xs font-medium text-muted-foreground">Kdy
          <input id="plan-when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="mt-1 h-12 w-full rounded-xl border border-input bg-background/35 px-4 text-base text-foreground" />
        </label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Popis (nepovinné)" aria-label="Popis plánu" className="min-h-20 w-full rounded-xl border border-input bg-background/35 px-4 py-3 text-base outline-none focus:ring-2 focus:ring-ring" />
        <VisibilityPicker idPrefix="plan" value={visibility} revealAt={revealAt} onChange={(v, r) => { setVisibility(v); setRevealAt(r); }} />
        <p className="text-[11px] text-muted-foreground">Připomínka přijde den předem, hodinu předem a při začátku.</p>
        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
        <Button type="button" onClick={add} disabled={insert.isPending || !title.trim() || !when} className="h-12 w-full rounded-xl">
          {insert.isPending ? <Loader2 className="animate-spin" /> : <Plus />} Přidat plán
        </Button>
      </div>

      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-full bg-secondary p-1">
        {[false, true].map((pastTab) => (
          <button key={String(pastTab)} role="tab" type="button" aria-selected={showPast === pastTab} onClick={() => setShowPast(pastTab)}
            className={`h-10 rounded-full text-sm font-medium ${showPast === pastTab ? "bg-card shadow-sm" : "text-muted-foreground"}`}>
            {pastTab ? `Proběhlé (${past.length})` : `Nadcházející (${upcoming.length})`}
          </button>
        ))}
      </div>

      {plans.isError && <p className="text-xs text-destructive">Plány se nepodařilo načíst.</p>}
      {list.length === 0 && !plans.isLoading ? (
        <p className="card-soft rounded-2xl p-5 text-center text-xs text-muted-foreground"><CalendarHeart className="mx-auto mb-2 h-6 w-6 text-gold" />{showPast ? "Zatím nic neproběhlo." : "Žádný nadcházející plán."}</p>
      ) : (
        <div className="space-y-2">
          {list.map((p) => {
            const mine = canEdit(p, me);
            const planItems = (items.data ?? []).filter((i) => i.plan_id === p.id);
            const badge = visibilityBadge(p);
            return (
              <article key={p.id} className={`glass rounded-2xl p-3 ${p.done ? "opacity-60" : ""}`}>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold">{p.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{formatWhen(p.starts_at)} · {partners[p.author].name}{badge ? ` · ${badge}` : ""}</p>
                    {p.notes && <p className="mt-1 break-words text-xs text-muted-foreground">{p.notes}</p>}
                  </div>
                  <div className="flex shrink-0">
                    <Button variant="ghost" size="icon" aria-label={p.done ? "Vrátit plán" : "Označit plán jako hotový"} className="h-11 w-11" disabled={update.isPending}
                      onClick={() => { audio.haptic("selection"); update.mutate({ id: p.id, patch: { done: !p.done } }); }}>
                      <Check className={p.done ? "text-primary" : "text-muted-foreground"} />
                    </Button>
                    {mine && (
                      <Button variant="ghost" size="icon" aria-label="Smazat plán" className="h-11 w-11 text-muted-foreground" disabled={remove.isPending}
                        onClick={() => { if (window.confirm("Opravdu smazat tento plán?")) remove.mutate(p.id, { onError: () => setError("Plán se nepodařilo smazat.") }); }}>
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                </div>
                {planItems.length > 0 && (
                  <ul className="mt-2 space-y-1 border-t border-border/60 pt-2">
                    {planItems.map((i) => (
                      <li key={i.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 text-xs">
                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">{KIND_LABEL[i.kind] ?? i.kind}</span>
                        <span className="min-w-0 break-words">{i.text}</span>
                        {canEdit(i, me) ? (
                          <button type="button" aria-label="Odebrat z plánu" className="flex h-9 w-9 items-center justify-center text-muted-foreground" onClick={() => itemWrite.remove.mutate(i.id)}><X className="h-3.5 w-3.5" /></button>
                        ) : <span />}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
