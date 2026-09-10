import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarPlus, Gift, Loader2, Sparkle, Wand2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { ideasFromText, type TextIdea } from "@/lib/ai.functions";
import { audio } from "@/lib/sound";
import type { PartnerId } from "@/lib/couple";

const QUICK = [
  "Máme volný víkend, chceme být venku a moc neutrácet.",
  "Večer doma, jsme unavení, ale chceme být spolu.",
  "Blíží se naše půlroční, chceme něco výjimečného.",
];

/** AI pomocník: z textu, který napíšeš nebo vložíš, vymyslí nápady na rande i přání. */
export function AiIdeas({ me, onSaved }: { me: PartnerId; onSaved: () => void }) {
  const ask = useServerFn(ideasFromText);
  const [text, setText] = useState("");
  const [ideas, setIdeas] = useState<TextIdea[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const run = async (source?: string) => {
    const input = (source ?? text).trim();
    if (!input) {
      setError("Napiš nebo vlož text, ze kterého má AI vyjít.");
      return;
    }
    if (source) setText(source);
    setLoading(true);
    setError(null);
    setSaved(null);
    audio.haptic(20);
    try {
      const result = await ask({ data: { text: input } });
      setIdeas(result.ideas);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Nápady se nepodařilo získat.");
    } finally {
      setLoading(false);
    }
  };

  const saveToCalendar = async (idea: TextIdea) => {
    const when = new Date();
    when.setDate(when.getDate() + 1);
    when.setHours(19, 0, 0, 0);
    const { error: insertError } = await supabase.from("events").insert({
      title: idea.title,
      notes: idea.why,
      starts_at: when.toISOString(),
      kind: "event",
      author: me,
    });
    if (insertError) {
      setError("Do kalendáře se to nepovedlo uložit.");
      return;
    }
    audio.haptic(35);
    setSaved(`„${idea.title}“ je v kalendáři na zítra v 19:00 — čas uprav v záložce Plán.`);
    onSaved();
  };

  const saveToWishes = async (idea: TextIdea) => {
    const { error: insertError } = await supabase.from("wishes").insert({
      title: idea.title,
      note: idea.why,
      author: me,
    });
    if (insertError) {
      setError("Do přání se to nepovedlo uložit.");
      return;
    }
    audio.haptic(35);
    setSaved(`„${idea.title}“ je v našich přáních.`);
    onSaved();
  };

  return (
    <div className="glass rounded-3xl p-4">
      <div className="flex items-center gap-2">
        <Wand2 className="h-4 w-4 text-gold" />
        <p className="text-xs uppercase tracking-wider text-muted-foreground">
          AI pomocník
        </p>
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">
        Napiš nebo vlož jakýkoliv text — náladu, poznámky, plány. AI si ho přečte a
        vymyslí z něj nápady na rande i přání.
      </p>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        placeholder="Např.: v pátek jsme oba doma, venku prší, chceme něco útulného…"
        className="mt-3 w-full resize-none rounded-2xl border border-input bg-background/40 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
      />

      <div className="mt-2 flex flex-wrap gap-2">
        {QUICK.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => void run(q)}
            disabled={loading}
            className="rounded-full border border-border bg-background/30 px-3 py-1.5 text-[11px] text-muted-foreground active:scale-95 disabled:opacity-60"
          >
            {q.split(",")[0]}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => void run()}
        disabled={loading}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3 text-sm font-semibold text-primary-foreground active:scale-95 disabled:opacity-60"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Sparkle className="h-4 w-4" />
        )}
        {loading ? "AI přemýšlí…" : "Vymyslet nápady z textu"}
      </button>

      {error && <p className="mt-3 text-xs text-destructive">{error}</p>}

      <AnimatePresence>
        {ideas.length > 0 && (
          <motion.ul
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 space-y-2"
          >
            {ideas.map((idea) => (
              <li
                key={idea.title}
                className="rounded-2xl border border-border bg-background/30 p-3"
              >
                <p className="text-sm font-semibold">{idea.title}</p>
                {idea.why && (
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {idea.why}
                  </p>
                )}
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => saveToCalendar(idea)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border py-2 text-xs active:scale-95"
                  >
                    <CalendarPlus className="h-3.5 w-3.5 text-gold" /> Do kalendáře
                  </button>
                  <button
                    type="button"
                    onClick={() => saveToWishes(idea)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border py-2 text-xs active:scale-95"
                  >
                    <Gift className="h-3.5 w-3.5 text-primary" /> Do přání
                  </button>
                </div>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>

      {saved && <p className="mt-3 text-xs text-muted-foreground">{saved}</p>}
    </div>
  );
}
