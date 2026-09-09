import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Send, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { audio } from "@/lib/sound";
import {
  formatRelative,
  notify,
  type Note,
  type PartnerId,
  type PartnerInfo,
} from "@/lib/couple";
import { pushToPartner } from "@/lib/push";
import { Avatar } from "./Avatar";


export function Notes({
  me,
  partners,
  notes,
  onChanged,
}: {
  me: PartnerId;
  partners: Record<PartnerId, PartnerInfo>;
  notes: Note[];
  onChanged: () => void;
}) {
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const lastId = useRef<string | null>(null);

  const newest = notes[0];

  useEffect(() => {
    if (!newest) return;
    if (lastId.current === null) {
      lastId.current = newest.id;
      return;
    }
    if (newest.id === lastId.current) return;
    lastId.current = newest.id;
    if (newest.author === me) return;
    audio.playChime();
    audio.haptic([30, 50]);
    notify(`Vzkaz od ${partners[newest.author].name} 💌`, newest.body);
  }, [newest, me, partners]);

  const send = async () => {
    const text = body.trim();
    if (!text) return;
    setSending(true);
    audio.haptic(30);
    await supabase.from("notes").insert({ author: me, body: text });
    pushToPartner(me, `Vzkaz od ${partners[me].name} 💌`, text, "note");
    setBody("");
    setSending(false);
    onChanged();
  };


  const remove = async (id: string) => {
    audio.haptic(50);
    await supabase.from("notes").delete().eq("id", id);
    onChanged();
  };

  return (
    <section className="space-y-4">
      <div className="card-soft rounded-3xl p-4">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          placeholder="Napiš něco jen pro ni/něj…"
          className="w-full resize-none rounded-2xl border border-input bg-secondary/50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        <button
          type="button"
          onClick={send}
          disabled={sending || body.trim().length === 0}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3 text-sm font-semibold text-primary-foreground active:scale-95 disabled:opacity-50"
        >
          <Send className="h-4 w-4" /> Poslat vzkaz
        </button>
      </div>

      {notes.length === 0 ? (
        <p className="py-8 text-center text-xs text-muted-foreground">
          Zatím tu nejsou žádné vzkazy.
        </p>
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {notes.map((note) => {
              const mine = note.author === me;
              return (
                <motion.article
                  key={note.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className={`card-soft flex gap-3 rounded-3xl p-4 ${
                    mine ? "border-him/25" : "border-her/25"
                  }`}
                >
                  <Avatar partner={note.author} info={partners[note.author]} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold">
                        {mine ? "Ty" : partners[note.author].name}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {formatRelative(note.created_at)}
                      </p>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed">
                      {note.body}
                    </p>
                  </div>
                  {mine && (
                    <button
                      type="button"
                      onClick={() => remove(note.id)}
                      aria-label="Smazat vzkaz"
                      className="self-start p-1 text-muted-foreground active:scale-90"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
