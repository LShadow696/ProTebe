import { useEffect, useId, useRef, useState } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { OTHER, useSendKiss, type Kiss, type PartnerId, type PartnerInfo } from "@/lib/couple";
import { audio } from "@/lib/sound";
import { pushToPartner } from "@/lib/push";

/** "Myslím na tebe" — hold the heart; the partner's heart pulses live. */
export function ThinkingOfYou({
  me,
  partners,
  kisses,
}: {
  me: PartnerId;
  partners: Record<PartnerId, PartnerInfo>;
  kisses: Kiss[];
}) {
  const partnerId = OTHER[me];
  const [holding, setHolding] = useState(false);
  const [partnerHolding, setPartnerHolding] = useState(false);
  const [met, setMet] = useState(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const holdingRef = useRef(false);
  const meetSent = useRef(false);
  const pulseTimer = useRef<number | null>(null);
  const partnerTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sendKiss = useSendKiss();
  const meetCount = kisses.filter((k) => k.kind === "meet").length;

  useEffect(() => {
    const channel = supabase.channel("protebe-touch", { config: { broadcast: { self: false } } });
    channel
      .on("broadcast", { event: "touch" }, ({ payload }) => {
        if (payload?.from !== partnerId) return;
        if (partnerTimeout.current) clearTimeout(partnerTimeout.current);
        const touching = Boolean(payload.holding);
        setPartnerHolding(touching);
        if (touching) partnerTimeout.current = setTimeout(() => setPartnerHolding(false), 4500);
      })
      .subscribe();
    channelRef.current = channel;
    return () => {
      supabase.removeChannel(channel);
      if (partnerTimeout.current) clearTimeout(partnerTimeout.current);
      setPartnerHolding(false);
      channelRef.current = null;
    };
  }, [partnerId]);

  // Partner's heartbeat pulse on this phone.
  useEffect(() => {
    if (!partnerHolding) return;
    audio.haptic([30, 120, 30]);
    const id = window.setInterval(() => audio.haptic([30, 120, 30]), 900);
    return () => window.clearInterval(id);
  }, [partnerHolding]);

  // Both touching at once.
  useEffect(() => {
    if (!(holding && partnerHolding) || meetSent.current) return;
    meetSent.current = true;
    setMet(true);
    audio.playChime();
    audio.haptic("success");
    if (me === "frantisek") sendKiss.mutate({ me, kind: "meet" });
    window.setTimeout(() => setMet(false), 2500);
  }, [holding, partnerHolding, me, sendKiss]);

  const broadcast = (value: boolean) =>
    channelRef.current?.send({ type: "broadcast", event: "touch", payload: { from: me, holding: value } });

  const start = () => {
    if (holdingRef.current) return;
    holdingRef.current = true;
    meetSent.current = false;
    setHolding(true);
    audio.haptic("light");
    audio.playHeartbeat();
    broadcast(true);
    pulseTimer.current = window.setInterval(() => broadcast(true), 1500);
  };

  const stop = () => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    setHolding(false);
    if (pulseTimer.current) window.clearInterval(pulseTimer.current);
    broadcast(false);
    if (!meetSent.current) {
      sendKiss.mutate({ me, kind: "think" }, {
        onSuccess: () =>
          pushToPartner(me, `${partners[me].name} na tebe právě myslí ❤️`, "Otevři appku a podrž srdíčko taky", "kiss"),
      });
    }
  };

  useEffect(() => () => { if (pulseTimer.current) window.clearInterval(pulseTimer.current); }, []);

  useEffect(() => {
    const pause = () => { if (document.visibilityState !== "visible") stop(); };
    document.addEventListener("visibilitychange", pause);
    return () => document.removeEventListener("visibilitychange", pause);
  });

  const active = holding || partnerHolding;
  const gradientId = useId();

  return (
    <section className="heart-experience relative py-4 text-center" aria-labelledby="think-title" data-active={active} data-met={met}>
      <div className="flex items-center justify-between gap-3 px-2 text-left">
        <h2 id="think-title" className="font-serif text-xl font-medium">Myslím na tebe</h2>
        <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground" aria-label={`${meetCount} společných dotyků`}>
          <Heart className="size-3.5 text-primary" aria-hidden="true" />
          <span className="tabular-nums">{meetCount}</span>
        </span>
      </div>

      <div className="heart-stage mx-auto relative flex h-44 w-56 items-center justify-center">
        <Button
          variant="ghost"
          type="button"
          aria-label="Podrž pro Myslím na tebe"
          aria-pressed={holding}
          aria-describedby="think-status"
          onPointerDown={(e) => { e.preventDefault(); start(); }}
          onPointerUp={stop}
          onPointerLeave={stop}
          onPointerCancel={stop}
          onBlur={stop}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); start(); } }}
          onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); stop(); } }}
          className="heart-touch relative h-40 w-44 touch-none select-none rounded-2xl p-0 hover:bg-transparent active:scale-100 [-webkit-touch-callout:none]"
        >
          <span className="heart-wave heart-wave-first" aria-hidden="true"><Heart /></span>
          <span className="heart-wave heart-wave-second" aria-hidden="true"><Heart /></span>
          <svg className="heart-art" viewBox="0 0 160 148" aria-hidden="true">
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" className="heart-stop-light" />
                <stop offset="46%" className="heart-stop-main" />
                <stop offset="100%" className="heart-stop-deep" />
              </linearGradient>
            </defs>
            <path fill={`url(#${gradientId})`} d="M80 135C63 122 17 91 11 61C3 20 52 1 80 31C108 1 157 20 149 61C143 91 97 122 80 135Z" />
            <path className="heart-highlight" d="M24 52C23 29 48 17 65 31" fill="none" strokeWidth="5" strokeLinecap="round" />
          </svg>
          <span className="heart-spark heart-spark-one" aria-hidden="true" />
          <span className="heart-spark heart-spark-two" aria-hidden="true" />
          <span className="heart-spark heart-spark-three" aria-hidden="true" />
        </Button>
      </div>

      <p id="think-status" className="mx-auto min-h-10 max-w-[18rem] text-[13px] leading-relaxed text-muted-foreground" aria-live="polite">
        {met
          ? "Právě teď jste tu spolu."
          : partnerHolding
            ? `${partners[partnerId].name} na tebe právě myslí`
            : holding
              ? "Posílám ti kousek svého srdce…"
              : `Pro ${partners[partnerId].name}, s láskou.`}
      </p>
    </section>
  );
}
