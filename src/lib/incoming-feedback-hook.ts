import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { audio } from "./sound";
import { newIncomingItems } from "./incoming-feedback";
import type { ChatMessage, Kiss, PartnerId, PartnerInfo } from "./couple";

export function useIncomingFeedback(me: PartnerId | null, messages: ChatMessage[] | undefined, kisses: Kiss[] | undefined, partners: Record<PartnerId, PartnerInfo>) {
  const seen = useRef<{ me: PartnerId | null; messages: Set<string> | null; kisses: Set<string> | null }>({ me, messages: null, kisses: null });
  useEffect(() => {
    const unlock = () => audio.unlock();
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock);
    return () => { window.removeEventListener("pointerdown", unlock); window.removeEventListener("keydown", unlock); };
  }, []);
  useEffect(() => {
    if (seen.current.me !== me) seen.current = { me, messages: null, kisses: null };
    if (!me) return;
    let received = false;
    if (messages) {
      const next = newIncomingItems(messages, seen.current.messages, me);
      seen.current.messages = next.seen;
      for (const item of next.incoming) {
        received = true;
        if (document.visibilityState === "visible") toast(`Nový vzkaz od ${partners[item.author].name}`, { id: `incoming-message-${item.id}`, description: item.image_path ? "Přišla ti fotka. Najdeš ji ve Vzkazech." : "Najdeš ho ve Vzkazech." });
      }
    }
    if (kisses) {
      const next = newIncomingItems(kisses, seen.current.kisses, me);
      seen.current.kisses = next.seen;
      for (const item of next.incoming) {
        received = true;
        if (document.visibilityState === "visible") toast(`${partners[item.author].name} na tebe myslí`, { id: `incoming-kiss-${item.id}` });
      }
    }
    if (received && document.visibilityState === "visible") { audio.playChime(); audio.haptic("success"); }
  }, [me, messages, kisses, partners]);
}