import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { sendPush } from "@/lib/push.functions";
import { OTHER, type PartnerId } from "@/lib/couple";

/** Public VAPID key — safe to ship to the browser. */
export const VAPID_PUBLIC_KEY =
  "BHhbd7KHT7-OKCMJwqTOelVnU2fiNx748mVms1CkcK__kV3J3wsJY9SUCo--Dxo8W6tcb4LwJv9viCnUGyuCPo8";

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
        if (active) setState(sub ? "on" : "off");
      } catch {
        if (active) setState("off");
      }
    })();
    return () => {
      active = false;
    };
  }, []);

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
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        }));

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
      });
      if (error) throw error;
      setState("on");
    } catch (e) {
      console.error("Push enable failed", e);
      setState("off");
    }
  }, [me]);

  const disable = useCallback(async () => {
    setState("working");
    try {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
        await sub.unsubscribe();
      }
    } catch (e) {
      console.error("Push disable failed", e);
    }
    setState("off");
  }, []);

  return { state, enable, disable };
}

/** Fire-and-forget push to the other phone. */
export function pushToPartner(
  me: PartnerId,
  title: string,
  body: string,
  tag?: string,
) {
  void sendPush({
    data: { to: OTHER[me], title, body, tag, url: "/" },
  }).catch((e) => console.error("sendPush failed", e));
}
