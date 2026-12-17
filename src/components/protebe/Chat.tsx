import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  CheckCheck,
  ImagePlus,
  Loader2,
  Reply,
  SendHorizonal,
  X,
} from "lucide-react";
import { audio } from "@/lib/sound";
import { compressImage } from "@/lib/image";
import { saveOrQueue } from "@/lib/offline-queue";
import {
  formatRelative,
  notify,
  useSendMessage,
  useMarkMessagesRead,
  useReactToMessage,
  useSignedUrls,
  type ChatMessage,
  type PartnerId,
  type PartnerInfo,
} from "@/lib/couple";
import { Avatar } from "./Avatar";
import { Button } from "@/components/ui/button";
import { ChatMessageText } from "./ChatLinkPreview";
import { PhotoLoadState } from "./PhotoLoadState";
import { shouldFollowChat } from "@/lib/chat-scroll";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const REACTIONS = ["❤️", "😍", "😂", "🥺", "👍", "🔥"];

export function Chat({
  me,
  partners,
  messages,
  loading,
}: {
  me: PartnerId;
  partners: Record<PartnerId, PartnerInfo>;
  messages: ChatMessage[];
  loading?: boolean;
}) {
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const messagesPane = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const lastId = useRef<string | null>(null);
  const readingIds = useRef(new Set<string>());
  const nearBottom = useRef(true);
  const previousMessages = useRef({ count: 0, newest: "" });
  const [newMessages, setNewMessages] = useState(0);
  const [openPhoto, setOpenPhoto] = useState<ChatMessage | null>(null);
  const photoTrigger = useRef<HTMLButtonElement | null>(null);
  const [visible, setVisible] = useState(document.visibilityState === "visible");

  useEffect(() => {
    const update = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  const queryClient = useQueryClient();
  const sendMessage = useSendMessage();
  const markRead = useMarkMessagesRead();
  const react = useReactToMessage();

  const newest = messages[messages.length - 1];

  const byId = useMemo(() => {
    const map: Record<string, ChatMessage> = {};
    messages.forEach((m) => { map[m.id] = m; });
    return map;
  }, [messages]);

  const imagePaths = useMemo(
    () => messages.map((m) => m.image_path).filter((p): p is string => !!p),
    [messages],
  );
  const photoQuery = useSignedUrls(imagePaths);
  const signed = photoQuery.data;

  const scrollToLatest = (smooth = true) => {
    const pane = messagesPane.current;
    if (!pane) return;
    pane.scrollTo({ top: pane.scrollHeight, behavior: smooth && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" });
    nearBottom.current = true;
    setNewMessages(0);
  };

  useEffect(() => {
    const pane = messagesPane.current;
    if (!pane) return;
    const previous = previousMessages.current;
    const newestId = newest?.id ?? "";
    previousMessages.current = { count: messages.length, newest: newestId };
    if (!newestId || newestId === previous.newest) return;
    if (shouldFollowChat({ initial: previous.count === 0, nearBottom: nearBottom.current, ownMessage: newest?.author === me })) {
      pane.scrollTo({ top: pane.scrollHeight, behavior: previous.count > 0 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" });
      setNewMessages(0);
    } else setNewMessages(count => count + Math.max(1, messages.length - previous.count));
  }, [messages.length, newest?.id, newest?.author, me]);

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
    notify(
      `Zpráva od ${partners[newest.author].name} 💬`,
      newest.body || (newest.image_path ? "📷 Fotka" : ""),
    );
  }, [newest, me, partners]);

  useEffect(() => {
    if (!visible) return;
    const unread = messages.filter((m) => m.author !== me && !m.read_at && !m.id.startsWith('temp-') && !readingIds.current.has(m.id));
    if (unread.length === 0) return;
    const ids = unread.map((m) => m.id);
    ids.forEach((id) => readingIds.current.add(id));
    markRead.mutate({ me, ids }, { onError: () => setError("Potvrzení přečtení se nepodařilo uložit. Zkus vzkazy znovu otevřít.") });
  }, [messages, me, markRead, visible]);

  const send = async (imagePath = failedPhoto ?? undefined) => {
    const text = body.trim();
    if ((!text && !imagePath) || sendMessage.isPending) return;

    const reply = replyTo?.id ?? null;
    setBody("");
    setReplyTo(null);
    setError(null);
    audio.haptic("light");

    try {
      const result = await sendMessage.mutateAsync({
        me,
        body: text,
        replyTo: reply,
        imagePath: imagePath ?? null,
        notice: {
          me,
          title: `Vzkaz od ${partners[me].name} 💬`,
          body: text || "📷 Poslal(a) ti fotku ve vzkazech",
          tag: "chat",
        },
      });
      setFailedPhoto(null);
      audio.haptic("success");
      if (result.queued) setError("Vzkaz je uložený v telefonu a odešle se po obnovení připojení.");
    } catch {
      setBody((current) => current || text);
      setReplyTo((current) => current ?? replyTo);
      setFailedPhoto(imagePath ?? null);
      setError("Vzkaz se nepodařilo odeslat. Zůstal připravený k opětovnému odeslání.");
      audio.haptic("error");
    }
  };

  const sendPhoto = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    audio.playShutter();
    try {
      const { blob, ext } = await compressImage(file);
      const path = `chat/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const id = crypto.randomUUID();
      const result = await saveOrQueue({
        table: "messages",
        action: "insert",
        row: { id, author: me, body: "", reply_to: null, image_path: path },
        upload: { path, blob, contentType: blob.type },
        notice: {
          me,
          title: `Vzkaz od ${partners[me].name} 💬`,
          body: "📷 Poslal(a) ti fotku ve vzkazech",
          tag: "chat",
        },
      });
      queryClient.setQueryData<ChatMessage[]>(["messages"], (old = []) => [...old, {
        id: result.queued ? `temp-${id}` : id,
        author: me,
        body: "",
        read_at: null,
        created_at: new Date().toISOString(),
        reply_to: null,
        reaction: null,
        reaction_by: null,
        image_path: path,
      }]);
      if (result.queued) setError("Fotka je uložená v telefonu a odešle se po obnovení připojení.");
      audio.haptic("success");
    } catch (e) {
      setError("Fotku se nepodařilo nahrát. Zkus to znovu.");
      audio.haptic("error");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const toggleReaction = (msg: ChatMessage, emoji: string) => {
    setPickerFor(null);
    audio.haptic("selection");
    const same = msg.reaction === emoji && msg.reaction_by === me;
    react.mutate({ me, id: msg.id, reaction: same ? null : emoji }, { onError: () => { setError("Reakci se nepodařilo uložit."); audio.haptic("error"); } });
  };

  return (
    <section className="flex h-[calc(100dvh-13rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] min-h-0 flex-col gap-3">
      <div
        ref={messagesPane}
        aria-label="Konverzace"
        onScroll={() => {
          const pane = messagesPane.current;
          if (!pane) return;
          nearBottom.current = pane.scrollHeight - pane.scrollTop - pane.clientHeight < 80;
          if (nearBottom.current) setNewMessages(0);
        }}
        className="card-soft min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-2xl p-3"
      >
        {loading && messages.length === 0 ? (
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
                const isTemp = msg.id.startsWith('temp-');
                const parent = msg.reply_to ? byId[msg.reply_to] : undefined;
                const photo = msg.image_path ? signed?.[msg.image_path] : undefined;
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16 }}
                    className={`flex items-end gap-2 ${mine ? "flex-row-reverse" : ""}`}
                  >
                    <Avatar partner={msg.author} info={partners[msg.author]} size="sm" />
                    <div className={`flex min-w-0 max-w-[78%] flex-col ${mine ? "items-end" : "items-start"}`}>
                      <div
                        onDoubleClick={() => !isTemp && setPickerFor(pickerFor === msg.id ? null : msg.id)}
                        className={`relative min-w-0 max-w-full rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                          mine
                            ? "bg-primary/90 text-primary-foreground"
                            : "bg-secondary/70 text-foreground"
                        } ${isTemp ? "opacity-70" : ""}`}
                      >
                        {parent && (
                          <div className="mb-1.5 rounded-lg border-l-2 border-current/40 bg-background/20 px-2 py-1 text-[11px] opacity-80">
                            <span className="block font-medium">{partners[parent.author].name}</span>
                            <span className="line-clamp-2">
                              {parent.body || (parent.image_path ? "📷 Fotka" : "")}
                            </span>
                          </div>
                        )}
                        {msg.image_path && (
                          <div className="mb-1.5 overflow-hidden rounded-xl bg-background/20">
                            {photo ? (
                              <button type="button" aria-label="Otevřít fotku ve vzkazu" onClick={event => { photoTrigger.current = event.currentTarget; setOpenPhoto(msg); }} className="block w-full">
                              <img
                                src={photo}
                                alt={msg.body || "Fotka ve vzkazu"}
                                loading="lazy"
                                className="aspect-[4/3] max-h-64 w-full object-cover"
                              />
                              </button>
                            ) : (
                              <PhotoLoadState busy={photoQuery.isFetching} onRetry={() => void photoQuery.refetch()} />
                            )}
                          </div>
                        )}
                        {msg.body && <ChatMessageText text={msg.body} />}
                        <span className="mt-1 flex items-center justify-end gap-1 text-[10px] opacity-70">
                          {formatRelative(msg.created_at)}
                          {mine && !isTemp &&
                            (msg.read_at ? (
                              <CheckCheck className="h-3 w-3" />
                            ) : (
                              <Check className="h-3 w-3" />
                            ))}
                        </span>
                        {msg.reaction && (
                          <button
                            type="button"
                            onClick={() => {
                              if (msg.reaction) toggleReaction(msg, msg.reaction);
                            }}
                            aria-label="Odebrat reakci"
                            className={`absolute -bottom-2.5 rounded-full border border-border bg-card px-1.5 py-0.5 text-[11px] leading-none shadow ${
                              mine ? "left-1" : "right-1"
                            }`}
                          >
                            {msg.reaction}
                          </button>
                        )}
                      </div>

                      {!isTemp && (
        <div className="mt-1 flex min-h-11 items-center gap-1 text-xs text-muted-foreground">
                          <button
                            type="button"
                            onClick={() => setPickerFor(pickerFor === msg.id ? null : msg.id)}
                            className="flex min-h-11 items-center gap-1 rounded-lg px-2 active:scale-95"
                          >
                            <span aria-hidden>🙂</span> reakce
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setReplyTo(msg);
                              composer.current?.focus();
                              audio.haptic("selection");
                            }}
                            className="flex min-h-11 items-center gap-1 rounded-lg px-2 active:scale-95"
                          >
                            <Reply className="h-3 w-3" /> odpovědět
                          </button>
                        </div>
                      )}

                      {pickerFor === msg.id && (
                        <div className="mt-1 grid grid-cols-6 rounded-xl border border-border bg-card p-1 shadow">
                          {REACTIONS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => toggleReaction(msg, emoji)}
                              aria-label={`Reagovat ${emoji}`}
                              className="flex h-10 w-10 items-center justify-center text-lg active:scale-90"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            <div ref={bottom} />
          </div>
        )}
      </div>

      {newMessages > 0 && <Button type="button" variant="secondary" onClick={() => scrollToLatest()}>Nové zprávy · {newMessages}</Button>}

      <Dialog open={!!openPhoto} onOpenChange={open => { if (!open) setOpenPhoto(null); }}>
        <DialogContent onCloseAutoFocus={event => { event.preventDefault(); photoTrigger.current?.focus(); }} className="max-h-[90dvh] w-[calc(100%_-_2rem)] overflow-y-auto rounded-2xl p-4">
          <DialogTitle>Fotka ve vzkazu</DialogTitle>
          <DialogDescription>{openPhoto?.body || "Váš společný vzkaz s fotkou."}</DialogDescription>
          {openPhoto?.image_path && signed?.[openPhoto.image_path] ? <img src={signed[openPhoto.image_path]} alt={openPhoto.body || "Fotka ve vzkazu"} className="max-h-[70dvh] w-full object-contain" /> : <PhotoLoadState busy={photoQuery.isFetching} onRetry={() => void photoQuery.refetch()} />}
        </DialogContent>
      </Dialog>

      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      {failedPhoto && <p className="text-xs text-muted-foreground">Fotka je připravená k opětovnému odeslání.</p>}

      {replyTo && (
        <div className="flex items-center gap-2 rounded-xl border border-border bg-secondary/40 px-3 py-2 text-xs">
          <Reply className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="flex-1 truncate">
            <span className="font-medium">{partners[replyTo.author].name}: </span>
            {replyTo.body || (replyTo.image_path ? "📷 Fotka" : "")}
          </span>
          <button type="button" onClick={() => setReplyTo(null)} aria-label="Zrušit odpověď" className="flex h-11 w-11 shrink-0 items-center justify-center">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="z-20 -mx-2 flex items-end gap-2 rounded-2xl border border-border bg-background/92 p-2 backdrop-blur-xl">
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => void sendPhoto(e.target.files)}
        />
        <Button
          variant="outline"
          size="icon"
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={uploading || sendMessage.isPending}
          aria-label="Poslat fotku"
          className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border border-input bg-secondary/40 active:scale-95 disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ImagePlus className="h-4 w-4" />
          )}
        </Button>
        <textarea
          ref={composer}
          aria-label="Napiš zprávu"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send();
            }
          }}
          rows={1}
          placeholder="Napiš zprávu…"
          className="max-h-32 min-h-[46px] min-w-0 flex-1 resize-none rounded-xl border border-input bg-secondary/40 px-4 py-3 text-base outline-none focus:ring-2 focus:ring-ring"
        />
        <Button
          size="icon"
          type="button"
          onClick={() => void send()}
          disabled={sendMessage.isPending || uploading || (body.trim().length === 0 && !failedPhoto)}
          aria-label="Poslat zprávu"
          className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground active:scale-95 disabled:opacity-50"
        >
          {sendMessage.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <SendHorizonal className="h-4 w-4" />
          )}
        </Button>
      </div>
    </section>
  );
}
