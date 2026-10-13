import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Heart } from "lucide-react";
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
  const sendKiss = useSendKiss();
  const meetCount = kisses.filter((k) => k.kind === "meet").length;

  useEffect(() => {
    const channel = supabase.channel("protebe-touch", { config: { broadcast: { self: false } } });
    channel
      .on("broadcast", { event: "touch" }, ({ payload }) => {
        if (payload?.from !== partnerId) return;
        setPartnerHolding(Boolean(payload.holding));
      })
      .subscribe();
    channelRef.current = channel;
    return () => {
      supabase.removeChannel(channel);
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

  const active = holding || partnerHolding;

  return (
    <section className="card-soft relative overflow-hidden rounded-2xl p-5 text-center" aria-labelledby="think-title">
      <h2 id="think-title" className="font-serif text-xl">Myslím na tebe</h2>
      <p className="mt-1 text-xs text-muted-foreground" aria-live="polite">
        {met
          ? "Potkali jste se! ❤️"
          : partnerHolding
            ? `${partners[partnerId].name} na tebe právě myslí — podrž srdíčko taky`
            : holding
              ? "Tvoje srdíčko teď pulzuje i na druhém telefonu"
              : "Podrž srdíčko a druhý telefon zapulzuje s tebou"}
      </p>

      <motion.button
        type="button"
        aria-label="Podrž pro Myslím na tebe"
        onPointerDown={(e) => { e.preventDefault(); start(); }}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") start(); }}
        onKeyUp={stop}
        animate={active ? { scale: [1, met ? 1.35 : 1.15, 1] } : { scale: 1 }}
        transition={active ? { duration: 0.9, repeat: Infinity } : { duration: 0.2 }}
        className="mx-auto mt-4 flex h-28 w-28 touch-none select-none items-center justify-center rounded-full border border-border bg-secondary/40 [-webkit-touch-callout:none]"
      >
        <Heart className={`h-14 w-14 text-primary ${active ? "fill-primary" : "fill-primary/15"}`} />
      </motion.button>

      <p className="mt-3 text-[11px] text-muted-foreground">
        Společných dotyků: <span className="text-gold">{meetCount}</span>
      </p>
    </section>
  );
}
