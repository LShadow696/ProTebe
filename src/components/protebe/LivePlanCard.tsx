import { useEffect, useState } from "react";
import { CalendarHeart, Check, Dices } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PartnerId, PartnerInfo, Presence } from "@/lib/couple";
import { usePlanItems, usePlans, useTableWrite } from "@/lib/together";
import { isVisibleTo, livePlan } from "@/lib/together-rules";
import { audio } from "@/lib/sound";

function countdown(ms: number) {
  const m = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(m / 60);
  return h > 0 ? `${h} h ${m % 60} min` : `${m} min`;
}

/** Live card on Home for today's or a running plan. */
export function LivePlanCard({ me, partners, presence }: { me: PartnerId; partners: Record<PartnerId, PartnerInfo>; presence: Presence[] }) {
  const plans = usePlans();
  const items = usePlanItems();
  const { update } = useTableWrite("plans");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const plan = livePlan((plans.data ?? []).filter((p) => isVisibleTo(p, me, now)), now);
  if (!plan) return null;
  const start = new Date(plan.starts_at).getTime();
  const running = start <= now;
  const lastDice = (items.data ?? []).filter((i) => i.plan_id === plan.id && i.kind === "dice").at(-1);
  const online = (["frantisek", "michaela"] as PartnerId[]).filter((id) => {
    const row = presence.find((p) => p.partner === id);
    return row && now - new Date(row.last_seen).getTime() < 2 * 60_000;
  });

  return (
    <section aria-label="Dnešní plán" className="card-soft relative overflow-hidden rounded-2xl border border-primary/30 p-5">
      <div className="flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full ${running ? "animate-pulse bg-primary" : "bg-gold"}`} />
        <p className="editorial-label">{running ? "Právě probíhá" : "Dnes"}</p>
      </div>
      <h3 className="mt-2 break-words text-xl font-semibold">{plan.title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        {running ? `Začalo před ${countdown(now - start)}` : `Začíná za ${countdown(start - now)}`}
      </p>
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        {online.length > 0 ? online.map((id) => (
          <span key={id} className="rounded-full bg-success/15 px-2.5 py-1 text-success">{partners[id].name} je tu</span>
        )) : <span className="rounded-full bg-secondary px-2.5 py-1 text-muted-foreground">Nikdo není v aplikaci</span>}
      </div>
      {lastDice && (
        <p className="mt-3 flex items-center gap-2 rounded-xl bg-secondary/70 p-2.5 text-sm"><Dices className="h-4 w-4 shrink-0 text-primary" /><span className="min-w-0 break-words">{lastDice.text}</span></p>
      )}
      {running && (
        <Button className="mt-4 w-full gap-2" disabled={update.isPending} onClick={() => { audio.haptic("success"); update.mutate({ id: plan.id, patch: { done: true } }); }}>
          <Check className="h-4 w-4" /> Hotovo
        </Button>
      )}
      {!running && <CalendarHeart className="absolute right-4 top-4 h-6 w-6 text-primary/40" aria-hidden />}
    </section>
  );
}
