import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Heart, Sparkles, Hand } from "lucide-react";
import {
  OTHER,
  formatRelative,
  isOnline,
  notify,
  useSendKiss,
  type Kiss,
  type PartnerId,
  type PartnerInfo,
  type Presence,
} from "@/lib/couple";
import { audio } from "@/lib/sound";
import { pushToPartner } from "@/lib/push";
import { Avatar } from "./Avatar";

const ACTIONS: { kind: string; label: string; icon: typeof Heart }[] = [
  { kind: "kiss", label: "Pusinka", icon: Heart },
  { kind: "hug", label: "Objetí", icon: Sparkles },
  { kind: "poke", label: "Šťouch", icon: Hand },
];

export function KissSync({
  me,
  partners,
  kisses,
  presence,
}: {
  me: PartnerId;
  partners: Record<PartnerId, PartnerInfo>;
  kisses: Kiss[];
  presence: Presence[];
}) {
  const partnerId = OTHER[me];
  const partnerPresence = presence.find((p) => p.partner === partnerId);
  const online = isOnline(partnerPresence);
  const [hearts, setHearts] = useState<number[]>([]);
  const lastSeenId = useRef<string | null>(null);
  
  const sendKiss = useSendKiss();

  const latest = kisses[0];

  useEffect(() => {
    if (!latest) return;
    if (lastSeenId.current === null) {
      lastSeenId.current = latest.id;
      return;
    }
    if (latest.id === lastSeenId.current) return;
    lastSeenId.current = latest.id;
    if (latest.author === me) return;

    setHearts((h) => [...h, Date.now()]);
    audio.playChime();
    audio.haptic([40, 60, 40]);
    notify(
      `Pusinka od ${partners[latest.author].name} 💋`,
      `${labelFor(latest.kind)} — otevři aplikaci a pusinku opiš`,
    );
  }, [latest, me, partners]);

  const send = async (kind: string) => {
    if (sendKiss.isPending) return;
    audio.haptic(35);
    audio.playHeartbeat();
    setHearts((h) => [...h, Date.now()]);
    
    sendKiss.mutate({ me, kind }, {
      onSuccess: () => {
        pushToPartner(
          me,
          `Pusinka od ${partners[me].name} 💋`,
          `${labelFor(kind)} — otevři aplikaci a pusinku opiš`,
          "kiss",
        );
      }
    });
  };

  return (
    <section className="card-soft relative overflow-hidden rounded-2xl p-5">
      <div className="pointer-events-none absolute inset-0">
        <AnimatePresence>
          {hearts.map((id) => (
            <motion.div
              key={id}
              className="absolute bottom-16 left-1/2"
              initial={{ opacity: 0, y: 0, scale: 0.6 }}
              animate={{ opacity: [0, 1, 0], y: -150, scale: 1.4 }}
              transition={{ duration: 1.8 }}
              onAnimationComplete={() => setHearts((h) => h.filter((x) => x !== id))}
            >
              <Heart className="h-8 w-8 fill-primary text-primary" />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative">
            {online && (
              <span className="absolute inset-0 animate-pulse-ring rounded-full border border-emerald-400/60" />
            )}
            <Avatar partner={partnerId} info={partners[partnerId]} size="md" online={online} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{partners[partnerId].name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {online
                ? "je právě tady s tebou"
                : partnerPresence
                  ? `naposledy ${formatRelative(partnerPresence.last_seen)}`
                  : "ještě tu nebyl(a)"}
            </p>
          </div>
        </div>
        {latest && (
          <div className="max-w-28 shrink-0 text-right">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
              poslední
            </p>
            <p className="truncate text-xs text-gold">
              {labelFor(latest.kind)} · {formatRelative(latest.created_at)}
            </p>
          </div>
        )}
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2">
        {ACTIONS.map((action) => (
          <button
            key={action.kind}
            type="button"
            disabled={sendKiss.isPending}
            onClick={() => send(action.kind)}
            className="flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-secondary/35 py-3 text-xs text-foreground transition active:scale-95 disabled:opacity-60"
          >
            <action.icon className="h-5 w-5 text-primary" />
            {action.label}
          </button>
        ))}
      </div>

      <p className="mt-3 text-center text-[11px] text-muted-foreground">
        Objeví se okamžitě na druhém telefonu.
      </p>
    </section>
  );
}

function labelFor(kind: string) {
  if (kind === "hug") return "objetí";
  if (kind === "poke") return "šťouch";
  if (kind === "think") return "myšlenku na tebe";
  if (kind === "meet") return "společný dotyk";
  return "pusinku";
}
