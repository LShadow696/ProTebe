import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, CheckCheck, Loader2, SendHorizonal } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { audio } from "@/lib/sound";
import {
  formatRelative,
  notify,
  type ChatMessage,
  type PartnerId,
  type PartnerInfo,
} from "@/lib/couple";
import { pushToPartner } from "@/lib/push";
import { Avatar } from "./Avatar";

/** Živý chat mezi oběma partnery, uložený ve společné databázi. */
export function Chat({
  me,
  partners,
  messages,
  loading,
  onChanged,
}: {
  me: PartnerId;
  partners: Record<PartnerId, PartnerInfo>;
  messages: ChatMessage[];
  loading?: boolean;
  onChanged: () => void;
}) {
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const lastId = useRef<string | null>(null);

  const newest = messages[messages.length - 1];

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages.length]);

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
    notify(`Zpráva od ${partners[newest.author].name} 💬`, newest.body);
  }, [newest, me, partners]);

  // označit zprávy od partnera jako přečtené
  useEffect(() => {
    const unread = messages.filter((m) => m.author !== me && !m.read_at);
    if (unread.length === 0) return;
    void supabase
      .from("messages")
      .update({ read_at: new Date().toISOString() })
      .in(
        "id",
        unread.map((m) => m.id),
      )
      .then(() => onChanged());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, me]);

  const send = async () => {
    const text = body.trim();
    if (!text) return;
    setSending(true);
    audio.haptic(30);
    const { error } = await supabase.from("messages").insert({ author: me, body: text });
    setSending(false);
    if (error) return;
    setBody("");
    pushToPartner(me, `Zpráva od ${partners[me].name} 💬`, text, "chat");
    onChanged();
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="card-soft min-h-[50vh] rounded-3xl p-3">
        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : messages.length === 0 ? (
          <p className="py-16 text-center text-xs text-muted-foreground">
            Zatím tu není žádná zpráva. Napiš první 💛
          </p>
        ) : (
          <div className="space-y-2">
            <AnimatePresence initial={false}>
              {messages.map((msg) => {
                const mine = msg.author === me;
                return (
                  <motion.div
                    key={msg.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex items-end gap-2 ${mine ? "flex-row-reverse" : ""}`}
                  >
                    <Avatar partner={msg.author} info={partners[msg.author]} size="sm" />
                    <div
                      className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        mine
                          ? "bg-primary/90 text-primary-foreground"
                          : "bg-secondary/70 text-foreground"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                      <span className="mt-1 flex items-center justify-end gap-1 text-[10px] opacity-70">
                        {formatRelative(msg.created_at)}
                        {mine &&
                          (msg.read_at ? (
                            <CheckCheck className="h-3 w-3" />
                          ) : (
                            <Check className="h-3 w-3" />
                          ))}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            <div ref={bottom} />
          </div>
        )}
      </div>

      <div className="flex items-end gap-2">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          rows={1}
          placeholder="Napiš zprávu…"
          className="max-h-32 min-h-[46px] flex-1 resize-none rounded-2xl border border-input bg-secondary/50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        <button
          type="button"
          onClick={send}
          disabled={sending || body.trim().length === 0}
          aria-label="Poslat zprávu"
          className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground active:scale-95 disabled:opacity-50"
        >
          {sending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <SendHorizonal className="h-4 w-4" />
          )}
        </button>
      </div>
    </section>
  );
}
