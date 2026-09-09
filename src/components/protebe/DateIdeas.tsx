import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarPlus, Loader2, RefreshCw, Wand2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { dateIdeas } from "@/lib/ai.functions";
import { audio } from "@/lib/sound";
import type { PartnerId } from "@/lib/couple";

/** AI nápady na rande — návrh lze jedním tapem uložit do společného kalendáře. */
export function DateIdeas({ me, onSaved }: { me: PartnerId; onSaved: () => void }) {
  const ask = useServerFn(dateIdeas);
  const [mood, setMood] = useState("");
  const [ideas, setIdeas] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedIdea, setSavedIdea] = useState<string | null>(null);

  const run = async () => {
    setLoading(true);
    setError(null);
    audio.haptic(20);
    try {
      const result = await ask({ data: { mood: mood.trim() || undefined } });
      setIdeas(result.ideas);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Nápady se nepodařilo získat.");
    } finally {
      setLoading(false);
    }
  };

  const saveToCalendar = async (idea: string) => {
    const title = idea.split("—")[0]?.trim() || idea.slice(0, 60);
    const when = new Date();
    when.setDate(when.getDate() + 1);
    when.setHours(19, 0, 0, 0);
    const { error: insertError } = await supabase.from("events").insert({
      title,
      notes: idea,
      starts_at: when.toISOString(),
      kind: "event",
      author: me,
    });
    if (insertError) {
      setError("Do kalendáře se to nepovedlo uložit.");
      return;
    }
    audio.haptic(35);
    setSavedIdea(idea);
    onSaved();
  };

  return (
    <div className="glass rounded-3xl p-4">
      <div className="flex items-center gap-2">
        <Wand2 className="h-4 w-4 text-gold" />
        <p className="text-xs uppercase tracking-wider text-muted-foreground">
          Nápady na rande
        </p>
      </div>

      <div className="mt-3 flex gap-2">
        <input
          value={mood}
          onChange={(e) => setMood(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void run()}
          placeholder="Nálada? (doma, venku, levně…)"
          className="flex-1 rounded-2xl border border-input bg-background/40 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        <button
          type="button"
          onClick={run}
          disabled={loading}
          aria-label="Vymyslet nápady"
          className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground active:scale-95 disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : ideas.length > 0 ? (
            <RefreshCw className="h-4 w-4" />
          ) : (
            <Wand2 className="h-4 w-4" />
          )}
        </button>
      </div>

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
                key={idea}
                className="flex items-start gap-2 rounded-2xl border border-border bg-background/30 p-3"
              >
                <p className="flex-1 text-sm leading-relaxed">{idea}</p>
                <button
                  type="button"
                  onClick={() => saveToCalendar(idea)}
                  aria-label="Uložit do kalendáře"
                  className="shrink-0 rounded-xl p-1.5 text-gold active:scale-90"
                >
                  <CalendarPlus className="h-4 w-4" />
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>

      {savedIdea && (
        <p className="mt-3 text-xs text-muted-foreground">
          Uloženo do kalendáře na zítra v 19:00 — čas můžeš upravit v záložce Plán.
        </p>
      )}
    </div>
  );
}
