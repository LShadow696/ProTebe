import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Award, Edit3 } from "lucide-react";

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
    <section className="cosmic-surface relative overflow-hidden rounded-2xl p-6 text-left">
      <button
        type="button"
        onClick={onEdit}
        aria-label="Upravit datum a jména"
        className="absolute right-4 top-4 rounded-xl border border-gold/20 bg-background/20 p-2 text-gold active:scale-95"
      >
        <Edit3 className="h-4 w-4" />
      </button>

      <div className="editorial-label">
        {future ? "Odpočet do" : "Spolu už"}
      </div>

      <motion.div
        key={days}
        initial={{ scale: 0.96, opacity: 0.6 }}
        animate={{ scale: 1, opacity: 1 }}
        className="mt-3 flex items-end gap-3"
      >
        <p className="text-gold-shimmer font-serif text-7xl leading-none">{days}</p>
        <p className="mb-1 font-serif text-2xl italic text-foreground/80">
          {days === 1 ? "den" : days >= 2 && days <= 4 ? "dny" : "dní"}
        </p>
      </motion.div>

      <div className="mt-5 grid grid-cols-3 gap-2 text-center">
        {[
          { label: "hodin", value: hours },
          { label: "minut", value: minutes },
          { label: "sekund", value: seconds },
        ].map((item) => (
          <div key={item.label} className="border-l border-border py-2 pl-3 first:border-l-0 first:pl-0">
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

      <div className="mt-5 border-t border-border pt-4 text-left">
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
            className="cosmic-button h-full rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.8 }}
          />
        </div>
      </div>
    </section>
  );
}
