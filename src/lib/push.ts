import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { sendPush } from "@/lib/push.functions";
import { type PartnerId } from "@/lib/couple";
import type { PushRequest } from "@/lib/push-request";

/** Fallback public VAPID key (must match the server key). */
export const VAPID_PUBLIC_KEY =
  "BE1cHi-sRJ1v_XeVui_ANVFuyAeR_aa3zV_q3XIjzed2iEO7yCwGp4g2RUAnJLx1pVztjUGZr6L-SmTkJUxHDmg";

/** Always subscribe with the key the server actually signs with. */
async function serverVapidKey(): Promise<string> {
  try {
    const res = await fetch("/api/public/vapid-key");
    const json = (await res.json()) as { key?: string };
    return json.key && json.key.length > 20 ? json.key : VAPID_PUBLIC_KEY;
  } catch {
    return VAPID_PUBLIC_KEY;
  }
}

function bytesToBase64Url(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return window
    .btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/** True when the existing subscription was created with a different VAPID key. */
function subscriptionKeyMismatch(sub: PushSubscription, key: string) {
  const applied = sub.options?.applicationServerKey;
  if (!applied) return false;
  return bytesToBase64Url(applied) !== key;
}

export type PushState =
  | "unsupported"
  | "open-in-new-tab"
  | "denied"
  | "off"
  | "on"
  | "working";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const normalized = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(normalized);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}

function toKey(sub: PushSubscription, name: "p256dh" | "auth") {
  const raw = sub.getKey(name);
  if (!raw) return "";
  const bytes = new Uint8Array(raw);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return window
    .btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function getRegistration() {
  return navigator.serviceWorker.register("/push-sw.js", { scope: "/" });
}

export function usePushNotifications(me: PartnerId | null) {
  const [state, setState] = useState<PushState>("off");
  const [error, setError] = useState<string | null>(null);
  const [discreet, setDiscreetState] = useState(false);
  const [discreetSaving, setDiscreetSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (
        typeof window === "undefined" ||
        !("Notification" in window) ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window)
      ) {
        if (active) setState("unsupported");
        return;
      }
      if (Notification.permission === "denied") {
        if (active) setState("denied");
        return;
      }
      if (Notification.permission !== "granted") {
        if (active) setState(window.top !== window.self ? "open-in-new-tab" : "off");
        return;
      }
      try {
        const reg = await navigator.serviceWorker.getRegistration("/");
        const sub = await reg?.pushManager.getSubscription();
        if (sub && me && active) {
          const { data: { user }, error: userError } = await supabase.auth.getUser();
          if (userError || !user) throw new Error("Přihlášení není dostupné");
          const { data: existing, error: readError } = await supabase
            .from("push_subscriptions")
            .select("discreet")
            .eq("endpoint", sub.endpoint)
            .maybeSingle();
          if (readError) throw readError;
          if (!active) return;
          const savedDiscreet = existing?.discreet ?? false;
          const { error: saveError } = await supabase.from("push_subscriptions").upsert({
            endpoint: sub.endpoint, partner: me, p256dh: toKey(sub, "p256dh"),
            auth: toKey(sub, "auth"), user_id: user.id, discreet: savedDiscreet,
          });
          if (saveError) throw saveError;
          if (active) setDiscreetState(savedDiscreet);
        }
        if (active) setState(sub ? "on" : "off");
      } catch {
        if (active) { setState("off"); setError("Upozornění se nepodařilo propojit s tímto telefonem. Zkus je znovu zapnout."); }
      }
    })();
    return () => {
      active = false;
    };
  }, [me]);

  const enable = useCallback(async () => {
    if (!me) return;
    if (
      !("Notification" in window) ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    ) {
      setState("unsupported");
      return;
    }
    if (window.top !== window.self && Notification.permission !== "granted") {
      setState("open-in-new-tab");
      return;
    }

    setState("working");
    setError(null);
    try {
      const permission =
        Notification.permission === "granted"
          ? "granted"
          : await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return;
      }

      const reg = await getRegistration();
      await navigator.serviceWorker.ready;
      const key = await serverVapidKey();

      let sub = await reg.pushManager.getSubscription();
      if (sub && subscriptionKeyMismatch(sub, key)) {
        // Subscription belongs to an old key — the server could never deliver to it.
        const oldEndpoint = sub.endpoint;
        await sub.unsubscribe().catch(() => undefined);
        await supabase.from("push_subscriptions").delete().eq("endpoint", oldEndpoint);
        sub = null;
      }
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(key),
        });
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Nepřihlášený uživatel");
      const { error } = await supabase.from("push_subscriptions").upsert({
        endpoint: sub.endpoint,
        partner: me,
        p256dh: toKey(sub, "p256dh"),
        auth: toKey(sub, "auth"),
        user_id: user.id,
        discreet,
      });
      if (error) throw error;
      setState("on");
    } catch (e) {
      console.error("Push enable failed", e);
      setError("Upozornění se nepodařilo zapnout. Zkontroluj připojení a zkus to znovu.");
      setState("off");
    }
  }, [me, discreet]);

  const setDiscreet = useCallback(async (enabled: boolean) => {
    const previous = discreet;
    setDiscreetState(enabled);
    setDiscreetSaving(true);
    setError(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (!sub) throw new Error("Upozornění nejsou na tomto telefonu zapnutá");
      const { error: updateError } = await supabase
        .from("push_subscriptions")
        .update({ discreet: enabled })
        .eq("endpoint", sub.endpoint);
      if (updateError) throw updateError;
    } catch (updateError) {
      console.error("Discreet push setting failed", updateError);
      setDiscreetState(previous);
      setError("Diskrétní režim se nepodařilo uložit. Zkus to znovu.");
    } finally {
      setDiscreetSaving(false);
    }
  }, [discreet]);

  const disable = useCallback(async () => {
    setState("working");
    setError(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        const { error: deleteError } = await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
        if (deleteError) throw deleteError;
        const unsubscribed = await sub.unsubscribe();
        if (!unsubscribed) throw new Error("Upozornění zůstávají zapnutá");
      }
      setState("off");
    } catch (e) {
      console.error("Push disable failed", e);
      setError("Upozornění se nepodařilo vypnout. Zkus to znovu.");
      setState("on");
    }
  }, []);

  // Silently re-subscribe when the stored subscription uses an outdated key.
  useEffect(() => {
    if (!me || state !== "on") return;
    let active = true;
    (async () => {
      try {
        const reg = await navigator.serviceWorker.getRegistration("/");
        const sub = await reg?.pushManager.getSubscription();
        if (!sub || !active) return;
        const key = await serverVapidKey();
        if (subscriptionKeyMismatch(sub, key) && active) await enable();
      } catch {
        /* ignore */
      }
    })();
    return () => {
      active = false;
    };
  }, [me, state, enable]);

  return { state, error, enable, disable, discreet, discreetSaving, setDiscreet };
}

/** Fire-and-forget push to the other phone. */
export function pushToPartner(
  me: PartnerId,
  event: Extract<PushRequest, { kind: "thinking" | "dice" }>,
) {
  void sendPush({
    data: { ...event, actor: me },
  })
    .then((result) => {
      try {
        window.localStorage.setItem(
          "protebe-last-push",
          JSON.stringify({ at: new Date().toISOString(), sent: result.sent, title: event.kind === "dice" ? "Kostky lásky" : "Srdíčko" }),
        );
      } catch { /* ignore */ }
    })
    .catch((e) => console.error("sendPush failed", e));
}
