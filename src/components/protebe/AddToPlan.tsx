import { useState } from "react";
import { CalendarPlus, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PartnerId } from "@/lib/couple";
import { formatWhen, useAddToPlan, usePlans } from "@/lib/together";
import { isVisibleTo } from "@/lib/together-rules";
import { audio } from "@/lib/sound";

/** Small control that drops a wish, promise or dice result into an upcoming plan. */
export function AddToPlan({ me, kind, refId, text, compact, inline }: {
  me: PartnerId;
  kind: "wish" | "promise" | "dice";
  refId?: string | null;
  text: string;
  compact?: boolean;
  inline?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const plans = usePlans();
  const add = useAddToPlan();
  const upcoming = (plans.data ?? []).filter((p) => !p.done && isVisibleTo(p, me) && new Date(p.starts_at).getTime() > Date.now() - 6 * 3600_000);

  if (saved) return <span className="inline-flex items-center gap-1 text-xs text-success"><Check className="h-3.5 w-3.5" /> V plánu</span>;

  return (
    <div className="relative">
      <Button type="button" variant="ghost" size={compact ? "icon" : "sm"} aria-label="Přidat do plánu" onClick={() => setOpen((o) => !o)} className={compact ? "h-11 w-11 text-muted-foreground" : "gap-1.5"}>
        <CalendarPlus className="h-4 w-4" />{!compact && "Uložit do plánu"}
      </Button>
      {open && (
        <div className={`${inline ? "relative" : "absolute right-0 z-20"} mt-1 w-64 rounded-xl border border-border bg-popover p-2 text-left shadow-lg`}>
          {upcoming.length === 0 ? (
            <p className="p-2 text-xs text-muted-foreground">Zatím nemáte žádný plán. Vytvořte ho v záložce Přání.</p>
          ) : upcoming.map((p) => (
            <button
              key={p.id}
              type="button"
              disabled={add.isPending}
              onClick={() => add.mutate({ plan_id: p.id, kind, ref_id: refId ?? null, text, author: me }, {
                onSuccess: () => { audio.haptic("success"); setSaved(true); setOpen(false); },
              })}
              className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-2 text-left text-sm hover:bg-secondary"
            >
              <span className="min-w-0 truncate">{p.title}</span>
              <span className="shrink-0 text-[11px] text-muted-foreground">{add.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : formatWhen(p.starts_at)}</span>
            </button>
          ))}
          {add.isError && <p className="p-2 text-xs text-destructive">Nepodařilo se uložit.</p>}
        </div>
      )}
    </div>
  );
}
