import { useState } from "react";
import { Gift, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PartnerId, PartnerInfo } from "@/lib/couple";
import { usePromises, useTableWrite, type Promise_ } from "@/lib/together";
import { canEdit, isVisibleTo, type Visibility } from "@/lib/together-rules";
import { audio } from "@/lib/sound";
import { VisibilityPicker, revealIso, visibilityBadge } from "./VisibilityPicker";
import { AddToPlan } from "./AddToPlan";

const STATUS: Record<Promise_["status"], string> = { open: "Čeká na uplatnění", claimed: "Uplatněno", done: "Splněno" };

export function Promises({ me, partners }: { me: PartnerId; partners: Record<PartnerId, PartnerInfo> }) {
  const query = usePromises();
  const { insert, update, remove } = useTableWrite("promises");
  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("shared");
  const [revealAt, setRevealAt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const items = (query.data ?? []).filter((p) => isVisibleTo(p, me));
  const other: PartnerId = me === "frantisek" ? "michaela" : "frantisek";

  const add = () => {
    const text = title.trim();
    if (!text || insert.isPending) return;
    setError(null);
    insert.mutate({
      title: text,
      author: me,
      visibility,
      reveal_at: revealIso(visibility, revealAt),
      ...(visibility === "shared" ? { notice: { me, title: `🎁 ${partners[me].name} ti něco slíbil/a`, body: text, tag: "promise" } } : {}),
    }, {
      onSuccess: (result) => {
        audio.haptic("success");
        if (result.queued) setError("Slib je uložený v telefonu a odešle se po připojení.");
        setTitle(""); setVisibility("shared"); setRevealAt("");
      },
      onError: () => setError("Slib se nepodařilo uložit."),
    });
  };

  const setStatus = (p: Promise_, status: Promise_["status"]) => {
    audio.haptic("selection");
    const now = new Date().toISOString();
    update.mutate({
      id: p.id,
      patch: { status, claimed_at: status === "claimed" ? now : p.claimed_at, done_at: status === "done" ? now : null },
      ...(status === "claimed" ? { notice: { me, title: `🎁 ${partners[me].name} uplatňuje slib`, body: p.title, tag: "promise" } } : {}),
      ...(status === "done" ? { notice: { me, title: "✅ Slib splněn", body: p.title, tag: "promise" } } : {}),
    }, {
      onSuccess: () => {
        audio.haptic("success");
      },
      onError: () => setError("Změnu se nepodařilo uložit."),
    });
  };

  return (
    <section className="space-y-3 pt-4" aria-labelledby="promises-title">
      <div>
        <p className="editorial-label">Sliby a kupóny</p>
        <h2 id="promises-title" className="mt-1 font-serif text-2xl">Slibuji ti…</h2>
      </div>
      <div className="card-soft space-y-3 rounded-2xl p-4">
        <label htmlFor="promise-title" className="text-xs font-medium text-muted-foreground">Co slíbíš partnerovi ({partners[other].name})?</label>
        <input id="promise-title" value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="Třeba masáž nebo snídaně do postele" className="h-12 w-full rounded-xl border border-input bg-background/35 px-4 text-base outline-none focus:ring-2 focus:ring-ring" />
        <VisibilityPicker idPrefix="promise" value={visibility} revealAt={revealAt} onChange={(v, r) => { setVisibility(v); setRevealAt(r); }} />
        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
        <Button type="button" onClick={add} disabled={insert.isPending || !title.trim()} className="h-12 w-full rounded-xl">
          {insert.isPending ? <Loader2 className="animate-spin" /> : <Plus />} Přidat slib
        </Button>
      </div>
      {query.isError && <p className="text-xs text-destructive">Sliby se nepodařilo načíst.</p>}
      {items.length === 0 && !query.isLoading ? (
        <p className="card-soft rounded-2xl p-5 text-center text-xs text-muted-foreground"><Gift className="mx-auto mb-2 h-6 w-6 text-gold" />Zatím žádný slib.</p>
      ) : (
        <div className="space-y-2">
          {items.map((p) => {
            const mine = canEdit(p, me);
            const badge = visibilityBadge(p);
            return (
              <article key={p.id} className={`glass grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl p-3 ${p.status === "done" ? "opacity-60" : ""}`}>
                <div className="min-w-0">
                  <p className={`break-words text-sm ${p.status === "done" ? "line-through" : ""}`}>{p.title}</p>
                  <p className="mt-1 truncate text-[11px] text-muted-foreground">Od {partners[p.author].name} · {STATUS[p.status]}{badge ? ` · ${badge}` : ""}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {!mine && p.status === "open" && <Button size="sm" variant="outline" onClick={() => setStatus(p, "claimed")} disabled={update.isPending}>Uplatnit</Button>}
                    {mine && p.status !== "done" && <Button size="sm" variant="outline" onClick={() => setStatus(p, "done")} disabled={update.isPending}>Splněno</Button>}
                    {mine && p.status === "done" && <Button size="sm" variant="ghost" onClick={() => setStatus(p, "open")} disabled={update.isPending}>Vrátit</Button>}
                  </div>
                </div>
                <div className="flex shrink-0 items-center">
                  {p.status !== "done" && <AddToPlan me={me} kind="promise" refId={p.id} text={p.title} compact />}
                  {mine && (
                    <Button variant="ghost" size="icon" aria-label="Smazat slib" className="h-11 w-11 text-muted-foreground" disabled={remove.isPending}
                      onClick={() => { if (window.confirm("Opravdu smazat tento slib?")) remove.mutate(p.id, { onError: () => setError("Slib se nepodařilo smazat.") }); }}>
                      <Trash2 />
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
