import { useMemo } from "react";
import type { ChatMessage, Kiss, Moment } from "@/lib/couple";

const monthKey = (iso: string) => iso.slice(0, 7);

export function CoupleStats({
  kisses,
  messages,
  moments,
}: {
  kisses: Kiss[];
  messages: ChatMessage[];
  moments: Moment[];
}) {
  const stats = useMemo(() => {
    const now = new Date();
    const cur = now.toISOString().slice(0, 7);
    const prevD = new Date(now.getFullYear(), now.getMonth() - 1, 15);
    const prev = prevD.toISOString().slice(0, 7);
    const count = <T extends { created_at: string }>(arr: T[], m: string, f?: (x: T) => boolean) =>
      arr.filter((x) => monthKey(x.created_at) === m && (!f || f(x))).length;
    const isKiss = (k: Kiss) => k.kind !== "meet" && k.kind !== "think";
    return [
      { label: "pusinek", emoji: "💋", now: count(kisses, cur, isKiss), before: count(kisses, prev, isKiss) },
      { label: "vzkazů", emoji: "💬", now: count(messages, cur), before: count(messages, prev) },
      { label: "společných dotyků", emoji: "🤝", now: count(kisses, cur, (k) => k.kind === "meet"), before: count(kisses, prev, (k) => k.kind === "meet") },
      { label: "myšlenek", emoji: "❤️", now: count(kisses, cur, (k) => k.kind === "think"), before: count(kisses, prev, (k) => k.kind === "think") },
      { label: "momentů", emoji: "📸", now: count(moments, cur), before: count(moments, prev) },
    ];
  }, [kisses, messages, moments]);

  const month = new Date().toLocaleDateString("cs-CZ", { month: "long" });
  const max = Math.max(1, ...stats.map((s) => s.now));

  return (
    <section className="card-soft rounded-2xl p-5">
      <p className="editorial-label">Naše bilance · {month}</p>
      <ul className="mt-3 space-y-3">
        {stats.map((s) => {
          const diff = s.now - s.before;
          return (
            <li key={s.label}>
              <div className="flex items-baseline justify-between text-sm">
                <span>
                  {s.emoji} <span className="font-semibold">{s.now}</span> {s.label}
                </span>
                <span className={`text-xs ${diff >= 0 ? "text-success" : "text-muted-foreground"}`}>
                  {diff === 0 ? "jako minule" : `${diff > 0 ? "+" : ""}${diff} oproti min. měsíci`}
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-700"
                  style={{ width: `${(s.now / max) * 100}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
