import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Award, Edit3, Heart, Sparkles } from "lucide-react";

export function Counter({
  startDate,
  onEdit,
}: {
  startDate: string;
  onEdit: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const start = new Date(`${startDate}T00:00:00`);
  const startTime = start.getTime();
  const future = startTime > now;
  const diff = Math.abs(now - startTime);

  const totalSeconds = Math.floor(diff / 1000);
  const totalMinutes = Math.floor(totalSeconds / 60);
  const totalHours = Math.floor(totalMinutes / 60);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const minutes = totalMinutes % 60;
  const seconds = totalSeconds % 60;
  const months = Math.floor(days / 30.4375);
  const restDays = Math.floor(days % 30.4375);

  const nextMilestone =
    days < 100 ? 100 : days < 183 ? 183 : days < 365 ? 365 : days < 730 ? 730 : 1095;
  const milestoneName =
    nextMilestone === 100
      ? "100 dní"
      : nextMilestone === 183
        ? "Půl roku"
        : nextMilestone === 365
          ? "První rok"
          : nextMilestone === 730
            ? "Dva roky"
            : "Tři roky";
  const toMilestone = Math.max(0, nextMilestone - days);
  const progress = Math.min(100, Math.round((days / nextMilestone) * 100));

  const formatted = start.toLocaleDateString("cs-CZ", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <section className="card-soft relative overflow-hidden rounded-3xl p-6 text-center">
      <button
        type="button"
        onClick={onEdit}
        aria-label="Upravit datum a jména"
        className="absolute right-3 top-3 rounded-full border border-border p-2 text-muted-foreground active:scale-95"
      >
        <Edit3 className="h-4 w-4" />
      </button>

      <div className="flex items-center justify-center gap-2 text-xs tracking-[0.25em] text-muted-foreground uppercase">
        <Sparkles className="h-3.5 w-3.5 text-gold" />
        {future ? "Odpočet do" : "Spolu už"}
      </div>

      <motion.div
        key={days}
        initial={{ scale: 0.96, opacity: 0.6 }}
        animate={{ scale: 1, opacity: 1 }}
        className="mt-3"
      >
        <p className="text-gold-shimmer font-serif text-6xl leading-none">{days}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {days === 1 ? "den" : days >= 2 && days <= 4 ? "dny" : "dní"}
        </p>
      </motion.div>

      <div className="mt-5 grid grid-cols-3 gap-2 text-center">
        {[
          { label: "hodin", value: hours },
          { label: "minut", value: minutes },
          { label: "sekund", value: seconds },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl bg-secondary/60 py-3">
            <p className="font-serif text-2xl text-foreground">
              {String(item.value).padStart(2, "0")}
            </p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
              {item.label}
            </p>
          </div>
        ))}
      </div>

      <p className="mt-4 text-xs text-muted-foreground">
        {months > 0 && (
          <>
            {months} {months === 1 ? "měsíc" : months < 5 ? "měsíce" : "měsíců"} a {restDays}{" "}
            dní ·{" "}
          </>
        )}
        od {formatted}
      </p>

      <div className="mt-5 rounded-2xl border border-border bg-secondary/40 p-4 text-left">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 text-gold">
            <Award className="h-3.5 w-3.5" />
            {milestoneName}
          </span>
          <span className="text-muted-foreground">
            {toMilestone === 0 ? "dnes!" : `za ${toMilestone} dní`}
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-background/60">
          <motion.div
            className="h-full rounded-full bg-primary"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.8 }}
          />
        </div>
      </div>

      <Heart className="pointer-events-none absolute -left-6 -top-6 h-24 w-24 text-primary/10" />
    </section>
  );
}
