import { useState } from "react";
import { motion } from "motion/react";
import { Check, Loader2, Plus, Sparkle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatRelative,
  useAddWish,
  useDeleteWish,
  useToggleWish,
  type PartnerId,
  type PartnerInfo,
  type Wish,
} from "@/lib/couple";
import { audio } from "@/lib/sound";
import { canEdit, isVisibleTo, type Visibility } from "@/lib/together-rules";
import { VisibilityPicker, revealIso, visibilityBadge } from "./VisibilityPicker";
import { AddToPlan } from "./AddToPlan";
import { Promises } from "./Promises";
import { Goals } from "./Goals";
import { Plans } from "./Plans";
import { SectionJump, type JumpSection } from "./SectionJump";
import { PartnerTasks } from "./PartnerTasks";
import { useAppearance } from "@/lib/appearance";
import { taskUnlock } from "@/lib/task-rules";

const WISH_SECTIONS: JumpSection[] = [
  { id: "wishes-title", label: "Přání" },
  { id: "goals-title", label: "Cíle" },
  { id: "promises-title", label: "Sliby" },
  { id: "plans-title", label: "Plány" },
];
const WISH_SECTIONS_WITH_TASKS: JumpSection[] = [...WISH_SECTIONS, { id: "tasks-title", label: "Úkoly" }];

export function Wishes({ me, partners, wishes, loading }: {
  me: PartnerId;
  partners: Record<PartnerId, PartnerInfo>;
  wishes: Wish[];
  loading?: boolean;
}) {
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<Visibility>("shared");
  const [revealAt, setRevealAt] = useState("");
  const unlock = taskUnlock(useAppearance().scheme);
  const addWish = useAddWish();
  const toggleWish = useToggleWish();
  const deleteWish = useDeleteWish();
  const visible = wishes.filter((wish) => isVisibleTo(wish, me));
  const open = visible.filter((wish) => !wish.done);
  const done = visible.filter((wish) => wish.done);

  const add = () => {
    const text = title.trim();
    if (!text || addWish.isPending) return;
    setError(null);
    addWish.mutate(
      {
        title: text,
        note: note.trim() || null,
        author: me,
        visibility,
        reveal_at: revealIso(visibility, revealAt),
        ...(visibility === "shared" ? { notice: { me, title: `Nové přání od ${partners[me].name} ✨`, body: text, tag: "wish" } } : {}),
      },
      {
        onSuccess: (result) => {
          audio.haptic(25);
          setTitle("");
          setNote("");
          if (result.queued) setError("Přání je uložené v telefonu a odešle se po připojení.");
          setVisibility("shared");
          setRevealAt("");
        },
        onError: () => setError("Přání se nepodařilo uložit. Zkus to prosím znovu."),
      },
    );
  };

  return (
    <section className="space-y-4" aria-labelledby="wishes-title">
      <SectionJump sections={unlock ? WISH_SECTIONS_WITH_TASKS : WISH_SECTIONS} label="Části záložky Přání" />
      <div>
        <p className="editorial-label">Jen pro nás dva</p>
        <h2 id="wishes-title" className="mt-1 font-serif text-3xl">Naše přání</h2>
      </div>

      <div className="card-soft space-y-3 rounded-2xl p-4">
        <label htmlFor="wish-title" className="text-xs font-medium text-muted-foreground">Co chceme spolu zažít?</label>
        <input
          id="wish-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          enterKeyHint="next"
          placeholder="Třeba víkend u moře"
          className="h-12 w-full rounded-xl border border-input bg-background/35 px-4 text-base outline-none focus:ring-2 focus:ring-ring"
        />
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && add()}
          enterKeyHint="done"
          placeholder="Detail (nepovinné)"
          className="h-12 w-full rounded-xl border border-input bg-background/35 px-4 text-base outline-none focus:ring-2 focus:ring-ring"
        />
        <VisibilityPicker idPrefix="wish" value={visibility} revealAt={revealAt} onChange={(v, r) => { setVisibility(v); setRevealAt(r); }} />
        {error && <p className="text-xs text-destructive">{error}</p>}
        <Button type="button" onClick={add} disabled={addWish.isPending || title.trim().length === 0} className="h-12 w-full rounded-xl">
          {addWish.isPending ? <Loader2 className="animate-spin" /> : <Plus />} Přidat přání
        </Button>
      </div>

      {loading && wishes.length === 0 ? (
        <div className="card-soft flex h-40 items-center justify-center rounded-2xl"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
      ) : visible.length === 0 ? (
        <div className="card-soft rounded-2xl p-8 text-center">
          <Sparkle className="mx-auto h-8 w-8 text-gold" />
          <p className="mt-3 font-serif text-lg">Seznam přání je prázdný</p>
          <p className="mt-1 text-xs text-muted-foreground">Napiš sem všechno, co spolu chcete zažít.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {[...open, ...done].map((wish) => (
            <motion.article key={wish.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 420, damping: 36 }} className={`glass grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3 rounded-2xl p-3 ${wish.done ? "opacity-60" : ""}`}>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={toggleWish.isPending}
                onClick={() => { setError(null); audio.haptic(20); toggleWish.mutate(wish, { onError: () => setError("Změnu přání se nepodařilo uložit. Zkus to znovu.") }); }}
                aria-label={wish.done ? "Vrátit mezi nesplněná" : "Označit jako splněné"}
                className={`h-11 w-11 rounded-full border ${wish.done ? "border-primary bg-primary/20 text-primary" : "border-border text-muted-foreground"}`}
              >
                <Check />
              </Button>
              <div className="min-w-0">
                <p className={`break-words text-sm ${wish.done ? "line-through opacity-70" : ""}`}>{wish.title}</p>
                {wish.note && <p className="mt-1 break-words text-xs text-muted-foreground">{wish.note}</p>}
                <p className="mt-1 truncate text-[11px] text-muted-foreground">{partners[wish.author].name}{visibilityBadge(wish) ? ` · ${visibilityBadge(wish)}` : ""}{wish.done_at ? ` · Splněno ${formatRelative(wish.done_at)}` : ""}</p>
              </div>
              {!wish.done ? <AddToPlan me={me} kind="wish" refId={wish.id} text={wish.title} compact /> : <span />}
              {canEdit(wish, me) ? <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={deleteWish.isPending}
                onClick={() => { if (!window.confirm("Opravdu smazat toto společné přání?")) return; setError(null); audio.haptic(50); deleteWish.mutate(wish.id, { onError: () => setError("Přání se nepodařilo smazat. Zkus to znovu.") }); }}
                aria-label="Smazat přání"
                className="h-11 w-11 text-muted-foreground"
              >
                <Trash2 />
              </Button> : <span className="w-11" aria-hidden />}
            </motion.article>
          ))}
        </div>
      )}

      <Goals me={me} partners={partners} />
      <Promises me={me} partners={partners} />
      <Plans me={me} partners={partners} />
      {unlock && <PartnerTasks me={me} partners={partners} mode={unlock} />}
    </section>
  );
}