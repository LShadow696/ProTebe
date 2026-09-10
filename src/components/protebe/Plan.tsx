import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CalendarDays,
  CalendarPlus,
  Check,
  Gift,
  Loader2,
  Plus,
  Sparkle,
  Trash2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { audio } from "@/lib/sound";
import { pushToPartner } from "@/lib/push";
import {
  countdownDays,
  downloadIcs,
  type CoupleEvent,
  type PartnerId,
  type PartnerInfo,
  type Wish,
} from "@/lib/couple";

const KINDS: { id: string; label: string }[] = [
  { id: "event", label: "Událost" },
  { id: "reminder", label: "Připomínka" },
  { id: "countdown", label: "Odpočet" },
];

const REMIND_OPTIONS: { value: number; label: string }[] = [
  { value: -1, label: "Bez připomínky" },
  { value: 0, label: "V čas události" },
  { value: 60, label: "Hodinu předem" },
  { value: 180, label: "3 hodiny předem" },
  { value: 1440, label: "Den předem" },
  { value: 10080, label: "Týden předem" },
];

export function remindLabel(minutes: number): string | null {
  if (minutes < 0) return null;
  return REMIND_OPTIONS.find((o) => o.value === minutes)?.label ?? null;
}

export function Plan({
  me,
  partners,
  events,
  wishes,
  loading,
  onChanged,
}: {
  me: PartnerId;
  partners: Record<PartnerId, PartnerInfo>;
  events: CoupleEvent[];
  wishes: Wish[];
  loading?: boolean;
  onChanged: () => void;
}) {
  const [view, setView] = useState<"calendar" | "wishes">("calendar");

  return (
    <section className="space-y-4">
      <div className="glass flex gap-1 rounded-xl p-1">
        {(
          [
            { id: "calendar", label: "Kalendář", icon: CalendarDays },
            { id: "wishes", label: "Přání", icon: Gift },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              audio.haptic(12);
              setView(item.id);
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-medium transition-colors ${
              view === item.id
                ? "bg-primary/20 text-primary"
                : "text-muted-foreground"
            }`}
          >
            <item.icon className="h-3.5 w-3.5" /> {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="glass flex h-40 items-center justify-center rounded-3xl">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : view === "calendar" ? (
        <Calendar me={me} partners={partners} events={events} onChanged={onChanged} />
      ) : (
        <Wishes me={me} partners={partners} wishes={wishes} onChanged={onChanged} />
      )}
    </section>
  );
}

/* ---------------- kalendář ---------------- */

function Calendar({
  me,
  partners,
  events,
  onChanged,
}: {
  me: PartnerId;
  partners: Record<PartnerId, PartnerInfo>;
  events: CoupleEvent[];
  onChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState("19:00");
  const [allDay, setAllDay] = useState(false);
  const [kind, setKind] = useState("event");
  const [remind, setRemind] = useState(1440);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { upcoming, past } = useMemo(() => {
    const now = Date.now() - 3600000;
    const sorted = [...events].sort(
      (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
    );
    return {
      upcoming: sorted.filter((e) => new Date(e.starts_at).getTime() >= now),
      past: sorted.filter((e) => new Date(e.starts_at).getTime() < now).reverse(),
    };
  }, [events]);

  const next = upcoming[0];

  const add = async () => {
    const text = title.trim();
    if (!text) return;
    setSaving(true);
    setError(null);
    const startsAt = allDay
      ? new Date(`${date}T09:00:00`).toISOString()
      : new Date(`${date}T${time}:00`).toISOString();

    const { error: insertError } = await supabase.from("events").insert({
      title: text,
      notes: notes.trim() || null,
      starts_at: startsAt,
      all_day: allDay,
      kind,
      remind_minutes: remind,
      author: me,
    });
    setSaving(false);
    if (insertError) {
      setError("Uložení se nepovedlo, zkus to prosím znovu.");
      return;
    }
    audio.haptic(30);
    pushToPartner(me, "Nová položka v kalendáři 📅", `${partners[me].name}: ${text}`, "event");
    setTitle("");
    setNotes("");
    setOpen(false);
    onChanged();
  };

  const toggleDone = async (event: CoupleEvent) => {
    audio.haptic(20);
    await supabase.from("events").update({ done: !event.done }).eq("id", event.id);
    onChanged();
  };

  const remove = async (event: CoupleEvent) => {
    audio.haptic(50);
    await supabase.from("events").delete().eq("id", event.id);
    onChanged();
  };

  return (
    <div className="space-y-4">
      {next && (
          <div className="glass-strong rounded-2xl p-5 text-center">
          <p className="text-[11px] uppercase tracking-widest text-muted-foreground">
            Nejbližší
          </p>
          <p className="mt-1 font-serif text-2xl">{next.title}</p>
          <p className="mt-1 text-xs text-muted-foreground">{formatWhen(next)}</p>
          <p className="text-gold-shimmer mt-3 font-serif text-4xl">
            {countdownLabel(next.starts_at)}
          </p>
          <button
            type="button"
            onClick={() => downloadIcs(next)}
            className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-border px-4 py-2.5 text-xs active:scale-95"
          >
            <CalendarPlus className="h-3.5 w-3.5 text-gold" /> Přidat do kalendáře v telefonu
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary/90 py-3.5 text-sm font-semibold text-primary-foreground backdrop-blur active:scale-95"
      >
        <Plus className="h-4 w-4" /> Přidat do kalendáře
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="glass space-y-3 rounded-2xl p-4">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Co nás čeká? (např. Rande v kině)"
                className="w-full rounded-2xl border border-input bg-background/40 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
              <div className="flex gap-2">
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="flex-1 rounded-2xl border border-input bg-background/40 px-3 py-3 text-sm outline-none"
                />
                {!allDay && (
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-28 rounded-2xl border border-input bg-background/40 px-3 py-3 text-sm outline-none"
                  />
                )}
              </div>
              <label className="flex items-center gap-2 px-1 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={allDay}
                  onChange={(e) => setAllDay(e.target.checked)}
                  className="h-4 w-4 accent-[var(--primary)]"
                />
                Celý den
              </label>
              <div className="flex gap-1.5">
                {KINDS.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => setKind(k.id)}
                    className={`flex-1 rounded-xl border px-2 py-2 text-[11px] ${
                      kind === k.id
                        ? "border-primary/60 bg-primary/15 text-primary"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {k.label}
                  </button>
                ))}
              </div>
              <select
                value={remind}
                onChange={(e) => setRemind(Number(e.target.value))}
                aria-label="Připomínka"
                className="w-full rounded-2xl border border-input bg-background/40 px-4 py-3 text-sm outline-none"
              >
                {REMIND_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    🔔 {o.label}
                  </option>
                ))}
              </select>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="Poznámka (nepovinné)"
                className="w-full resize-none rounded-2xl border border-input bg-background/40 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
              {error && <p className="text-xs text-destructive">{error}</p>}
              <button
                type="button"
                onClick={add}
                disabled={saving || title.trim().length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3 text-sm font-semibold text-primary-foreground active:scale-95 disabled:opacity-50"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                Uložit
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {upcoming.length === 0 && past.length === 0 ? (
        <div className="glass rounded-2xl p-8 text-center">
          <CalendarDays className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-3 font-serif text-lg">Kalendář je zatím prázdný</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Přidej první rande, výročí nebo připomínku — uvidíte ji oba.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {upcoming.map((event) => (
            <EventRow
              key={event.id}
              event={event}
              author={partners[event.author].name}
              onToggle={() => toggleDone(event)}
              onDelete={() => remove(event)}
            />
          ))}
          {past.length > 0 && (
            <p className="pt-3 text-[11px] uppercase tracking-widest text-muted-foreground">
              Bylo
            </p>
          )}
          {past.map((event) => (
            <EventRow
              key={event.id}
              event={event}
              author={partners[event.author].name}
              dim
              onToggle={() => toggleDone(event)}
              onDelete={() => remove(event)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function EventRow({
  event,
  author,
  dim,
  onToggle,
  onDelete,
}: {
  event: CoupleEvent;
  author: string;
  dim?: boolean;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <motion.div
      layout
      className={`glass flex items-center gap-3 rounded-2xl p-3 ${dim ? "opacity-60" : ""}`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-label="Hotovo"
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
          event.done ? "border-primary bg-primary/20 text-primary" : "border-border text-muted-foreground"
        }`}
      >
        <Check className="h-4 w-4" />
      </button>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm ${event.done ? "line-through opacity-70" : ""}`}>
          {event.title}
        </p>
        <p className="truncate text-[11px] text-muted-foreground">
          {formatWhen(event)} · {author}
          {event.notes ? ` · ${event.notes}` : ""}
          {remindLabel(event.remind_minutes) ? ` · 🔔 ${remindLabel(event.remind_minutes)}` : ""}
        </p>
      </div>
      <button
        type="button"
        onClick={() => downloadIcs(event)}
        aria-label="Do kalendáře v telefonu"
        className="p-2 text-gold active:scale-90"
      >
        <CalendarPlus className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label="Smazat"
        className="p-2 text-muted-foreground active:scale-90"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </motion.div>
  );
}

function formatWhen(event: CoupleEvent) {
  const d = new Date(event.starts_at);
  const day = d.toLocaleDateString("cs-CZ", {
    weekday: "short",
    day: "numeric",
    month: "long",
  });
  if (event.all_day) return day;
  return `${day} · ${d.toLocaleTimeString("cs-CZ", { hour: "2-digit", minute: "2-digit" })}`;
}

function countdownLabel(iso: string) {
  const days = countdownDays(iso);
  if (days <= 0) return "dnes";
  if (days === 1) return "zítra";
  if (days < 5) return `za ${days} dny`;
  return `za ${days} dní`;
}

/* ---------------- přání ---------------- */

function Wishes({
  me,
  partners,
  wishes,
  onChanged,
}: {
  me: PartnerId;
  partners: Record<PartnerId, PartnerInfo>;
  wishes: Wish[];
  onChanged: () => void;
}) {
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);

  const open = wishes.filter((w) => !w.done);
  const done = wishes.filter((w) => w.done);

  const add = async () => {
    const text = title.trim();
    if (!text) return;
    setSaving(true);
    const { error } = await supabase.from("wishes").insert({ title: text, author: me });
    setSaving(false);
    if (error) return;
    audio.haptic(25);
    setTitle("");
    pushToPartner(me, "Nové přání ✨", `${partners[me].name}: ${text}`, "wish");
    onChanged();
  };

  const toggle = async (wish: Wish) => {
    audio.haptic(20);
    await supabase
      .from("wishes")
      .update({ done: !wish.done, done_at: wish.done ? null : new Date().toISOString() })
      .eq("id", wish.id);
    onChanged();
  };

  const remove = async (wish: Wish) => {
    audio.haptic(50);
    await supabase.from("wishes").delete().eq("id", wish.id);
    onChanged();
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void add()}
          placeholder="Co si spolu přejeme?"
          className="glass flex-1 rounded-2xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        <button
          type="button"
          onClick={add}
          disabled={saving || title.trim().length === 0}
          aria-label="Přidat přání"
          className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground active:scale-95 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
        </button>
      </div>

      {wishes.length === 0 ? (
        <div className="glass rounded-2xl p-8 text-center">
          <Sparkle className="mx-auto h-8 w-8 text-gold" />
          <p className="mt-3 font-serif text-lg">Seznam přání je prázdný</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Napiš sem všechno, co spolu chcete zažít.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {[...open, ...done].map((wish) => (
            <motion.div
              key={wish.id}
              layout
              className={`glass flex items-center gap-3 rounded-2xl p-3 ${wish.done ? "opacity-60" : ""}`}
            >
              <button
                type="button"
                onClick={() => toggle(wish)}
                aria-label="Splněno"
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                  wish.done
                    ? "border-primary bg-primary/20 text-primary"
                    : "border-border text-muted-foreground"
                }`}
              >
                <Check className="h-4 w-4" />
              </button>
              <div className="min-w-0 flex-1">
                <p className={`truncate text-sm ${wish.done ? "line-through" : ""}`}>
                  {wish.title}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {partners[wish.author].name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => remove(wish)}
                aria-label="Smazat"
                className="p-2 text-muted-foreground active:scale-90"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
