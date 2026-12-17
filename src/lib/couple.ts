import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { queuedPhotoUrls, saveOrQueue, type OfflineNotice } from "@/lib/offline-queue";
import { offlineRow } from "@/lib/offline-rules";
import { partnerProfiles } from "@/lib/partner-profiles";
import { MEMBERSHIP_KEY, accessDecision } from "@/lib/access-rules";
import type { QueryClient } from "@tanstack/react-query";

export const COUPLE_EMAIL = "my@protebe.app";
export const BUCKET = "moments";

export type PartnerId = "frantisek" | "michaela";

export interface PartnerInfo {
  name: string;
  fullName: string;
  nickname: string;
  facebookUrl: string;
  instagramUrl: string;
  avatarUrl: string;
}

export interface CoupleSettings {
  id: string;
  start_date: string;
  partner_a: PartnerInfo;
  partner_b: PartnerInfo;
}

export interface Moment {
  id: string;
  storage_path: string;
  caption: string | null;
  location: string | null;
  author: PartnerId;
  favorite: boolean;
  album_id?: string | null;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  author: PartnerId;
  body: string | null;
  read_at: string | null;
  created_at: string;
  reply_to: string | null;
  reaction: string | null;
  reaction_by: PartnerId | null;
  image_path: string | null;
}

export interface Kiss {
  id: string;
  author: PartnerId;
  kind: string;
  created_at: string;
}

export interface CoupleEvent {
  id: string;
  title: string;
  notes: string | null;
  starts_at: string;
  all_day: boolean;
  kind: string;
  author: PartnerId;
  done: boolean;
  remind_minutes: number;
  reminded_at: string | null;
  created_at: string;
}

export interface Wish {
  id: string;
  title: string;
  note: string | null;
  author: PartnerId;
  done: boolean;
  done_at: string | null;
  created_at: string;
  visibility?: string;
  reveal_at?: string | null;
}

export interface Presence {
  partner: PartnerId;
  last_seen: string;
}

export const OTHER: Record<PartnerId, PartnerId> = {
  frantisek: "michaela",
  michaela: "frantisek",
};

/* ---------------- identity on this device ---------------- */

const IDENTITY_KEY = "protebe_identity";

export function readIdentity(): PartnerId | null {
  if (typeof window === "undefined") return null;
  const v = window.localStorage.getItem(IDENTITY_KEY);
  return v === "frantisek" || v === "michaela" ? v : null;
}

export const PARTNER_EMAIL: Record<PartnerId, string> = {
  frantisek: "frantisek@protebe.app",
  michaela: "michaela@protebe.app",
};

/** Partner bound to a personal account, or null for the legacy shared login. */
export function partnerFromEmail(email: string | null | undefined): PartnerId | null {
  if (email === PARTNER_EMAIL.frantisek) return "frantisek";
  if (email === PARTNER_EMAIL.michaela) return "michaela";
  return null;
}

export function useIdentity() {
  const [identity, setIdentity] = useState<PartnerId | null>(null);
  const [locked, setLocked] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const apply = (email: string | null | undefined) => {
      const bound = partnerFromEmail(email);
      if (!active) return;
      if (bound) {
        if (readIdentity() !== bound) window.localStorage.setItem(IDENTITY_KEY, bound);
        setIdentity(bound);
      } else setIdentity(readIdentity());
      setLocked(!!bound);
      setReady(true);
    };
    supabase.auth.getSession().then(({ data }) => apply(data.session?.user.email)).catch(() => apply(null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => apply(session?.user.email));
    const refresh = () => supabase.auth.getSession().then(({ data }) => apply(data.session?.user.email)).catch(() => {});
    window.addEventListener("protebe-identity-changed", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      active = false;
      sub.subscription.unsubscribe();
      window.removeEventListener("protebe-identity-changed", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const choose = (id: PartnerId) => {
    if (locked) return;
    window.localStorage.setItem(IDENTITY_KEY, id);
    setIdentity(id);
    window.dispatchEvent(new Event("protebe-identity-changed"));
  };

  return { identity, ready, choose, locked };
}

/* ---------------- session (shared secret code) ---------------- */

export function useCoupleSession() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setSignedIn(!!data.session);
    }).catch(() => { if (active) setSignedIn(false); });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      // Any sign-out (button, another tab, ended session) forgets what this phone saved.
      if (event === "SIGNED_OUT") forgetPrivateData(queryClient);
      setSignedIn(!!session);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [queryClient]);

  return signedIn;
}

/** Removes every private record this phone saved: restored lists, the saved copy and opened photos. */
export function forgetPrivateData(queryClient: QueryClient) {
  clearPhotoCache();
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== MEMBERSHIP_KEY });
  try { window.localStorage.removeItem("protebe-cache"); } catch { /* storage unavailable */ }
}

/**
 * Re-checks with the backend that this account is still a member, on open, on return to the app
 * and every minute. Until a check succeeds nothing private is shown; a confirmed "no" forgets
 * all saved private data on this phone.
 */
export function useMembershipAccess(enabled: boolean) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: [MEMBERSHIP_KEY],
    enabled,
    staleTime: 0,
    gcTime: 0,
    retry: 1,
    refetchInterval: 60_000,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    meta: { persist: false },
    queryFn: async (): Promise<boolean> => {
      const { data: session } = await supabase.auth.getSession();
      const userId = session.session?.user.id;
      if (!userId) return false;
      const { data, error } = await supabase.rpc("is_couple_member", { _user_id: userId });
      if (error) throw error;
      return data === true;
    },
  });
  const decision = enabled
    ? accessDecision({ member: query.data, failed: query.isError, paused: query.fetchStatus === "paused" })
    : "wait";
  useEffect(() => {
    if (decision === "revoked") forgetPrivateData(queryClient);
  }, [decision, queryClient]);
  return decision;
}

/** Signs in to the partner's own account; falls back to the legacy shared code during the transition. */
export async function unlockWithCode(code: string, partner?: PartnerId) {
  const password = code.trim();
  if (partner) {
    const own = await supabase.auth.signInWithPassword({ email: PARTNER_EMAIL[partner], password });
    if (!own.error) return { ok: true as const };
  }
  const { error } = await supabase.auth.signInWithPassword({
    email: COUPLE_EMAIL,
    password,
  });
  if (!error && partner && typeof window !== "undefined") {
    window.localStorage.setItem(IDENTITY_KEY, partner);
    window.dispatchEvent(new Event("protebe-identity-changed"));
  }
  return error ? { ok: false as const, message: error.message } : { ok: true as const };
}

/* ---------------- realtime-backed data ---------------- */

const TABLES = [
  "couple_settings",
  "moments",
  "messages",
  "moods",
  "kisses",
  "presence",
  "events",
  "wishes",
  "daily_answers",
  "promises",
  "plans",
  "plan_items",
  "notification_prefs",
  "goals",
  "partner_tasks",
  "albums",
] as const;

export type SyncStatus = "connecting" | "synced" | "offline" | "error";

export function useRealtimeSync(enabled: boolean) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<SyncStatus>(() =>
    typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "connecting",
  );
  const [connectionAttempt, setConnectionAttempt] = useState(0);

  const refreshSharedData = useCallback(async () => {
    await Promise.all(
      TABLES.map((table) => queryClient.invalidateQueries({ queryKey: [table] })),
    );
  }, [queryClient]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    setStatus(navigator.onLine ? "connecting" : "offline");

    const channel = supabase.channel(`protebe-sync-${connectionAttempt}-${crypto.randomUUID()}`);

    TABLES.forEach((table) => {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        () => {
          void queryClient.invalidateQueries({ queryKey: [table] });
        },
      );
    });

    channel.subscribe((channelStatus) => {
      if (!active) return;
      if (channelStatus === "SUBSCRIBED") {
        setStatus("synced");
        void refreshSharedData();
        return;
      }
      if (channelStatus === "CHANNEL_ERROR" || channelStatus === "TIMED_OUT") {
        setStatus(navigator.onLine ? "error" : "offline");
        retryTimer = setTimeout(() => {
          if (active && navigator.onLine) setConnectionAttempt((attempt) => attempt + 1);
        }, 4000);
        return;
      }
      if (channelStatus === "CLOSED") {
        setStatus(navigator.onLine ? "connecting" : "offline");
      }
    });

    return () => {
      active = false;
      if (retryTimer) clearTimeout(retryTimer);
      supabase.removeChannel(channel);
    };
  }, [connectionAttempt, enabled, queryClient, refreshSharedData]);

  useEffect(() => {
    if (!enabled) return;
    const restore = () => {
      if (!navigator.onLine) {
        setStatus("offline");
        return;
      }
      void refreshSharedData();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") restore();
    };
    const onOnline = () => {
      setStatus("connecting");
      setConnectionAttempt((attempt) => attempt + 1);
      void refreshSharedData();
    };
    const onOffline = () => setStatus("offline");

    window.addEventListener("focus", restore);
    const refreshTimer = window.setInterval(() => {
      if (document.visibilityState === "visible" && navigator.onLine) void refreshSharedData();
    }, 30000);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", restore);
      window.clearInterval(refreshTimer);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled, refreshSharedData]);

  return status;
}

export function useSettings(enabled: boolean) {
  return useQuery({
    queryKey: ["couple_settings"],
    enabled,
    queryFn: async (): Promise<CoupleSettings> => {
      const { data, error } = await supabase
        .from("couple_settings")
        .select("*")
        .eq("id", "main")
        .maybeSingle();
      if (error) throw error;
      if (data) return data as unknown as CoupleSettings;

      const { data: created, error: insertError } = await supabase
        .from("couple_settings")
        .upsert({ id: "main" }, { onConflict: "id" })
        .select("*")
        .single();
      if (insertError) throw insertError;
      return created as unknown as CoupleSettings;
    },
  });
}

export function usePartners(settings?: CoupleSettings) {
  return useMemo(() => partnerProfiles(settings), [settings]);
}

export function useMoments(enabled: boolean) {
  return useQuery({
    queryKey: ["moments"],
    enabled,
    queryFn: async (): Promise<Moment[]> => {
      const { data, error } = await supabase
        .from("moments")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Moment[];
    },
  });
}

export function useMessages(enabled: boolean) {
  return useQuery({
    queryKey: ["messages"],
    enabled,
    queryFn: async (): Promise<ChatMessage[]> => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(0, 999);
      if (error) throw error;
      const rows = [...(data ?? [])];
      if (rows.length === 1000) {
        const { data: older, error: olderError } = await supabase.from("messages")
          .select("*").order("created_at", { ascending: false })
          .order("id", { ascending: false }).range(1000, 1999);
        if (olderError) throw olderError;
        rows.push(...(older ?? []));
      }
      return rows.reverse() as unknown as ChatMessage[];
    },
  });
}

export function useKisses(enabled: boolean) {
  return useQuery({
    queryKey: ["kisses"],
    enabled,
    queryFn: async (): Promise<Kiss[]> => {
      const { data, error } = await supabase
        .from("kisses")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as unknown as Kiss[];
    },
  });
}

export function usePresence(enabled: boolean, me: PartnerId | null) {
  const query = useQuery({
    queryKey: ["presence"],
    enabled,
    refetchInterval: enabled ? 30000 : false,
    queryFn: async (): Promise<Presence[]> => {
      const { data, error } = await supabase.from("presence").select("*");
      if (error) throw error;
      return (data ?? []) as unknown as Presence[];
    },
  });

  useEffect(() => {
    if (!enabled || !me) return;
    const beat = () => {
      supabase.from("presence").upsert({ partner: me, last_seen: new Date().toISOString() }).then(() => {});
    };
    beat();
    const timer = setInterval(beat, 45000);
    const onFocus = () => { if (document.visibilityState === "visible") beat(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [enabled, me]);

  return query;
}

export function isOnline(row?: Presence) {
  if (!row) return false;
  return Date.now() - new Date(row.last_seen).getTime() < 90000;
}

const photoUrlCache = new Map<string, string>();

/** Forgets every downloaded photo, e.g. when the phone is locked or signed out. */
export function clearPhotoCache() {
  for (const url of photoUrlCache.values()) URL.revokeObjectURL(url);
  photoUrlCache.clear();
}

/**
 * Photos are downloaded with the signed-in session, so every request passes the
 * storage access rules. No shareable link to a private photo is ever created.
 */
async function downloadPhotos(paths: string[]): Promise<number> {
  const pending = paths.filter((path) => !photoUrlCache.has(path));
  let failed = 0;
  let next = 0;
  const worker = async () => {
    while (next < pending.length) {
      const path = pending[next++];
      if (!path) continue;
      const { data, error } = await supabase.storage.from(BUCKET).download(path);
      if (error || !data) { failed += 1; continue; }
      if (!photoUrlCache.has(path)) photoUrlCache.set(path, URL.createObjectURL(data));
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, pending.length) }, worker));
  return failed;
}

export function useSignedUrls(paths: string[]) {
  const key = paths.join("|");
  return useQuery({
    queryKey: ["photo-urls", key],
    enabled: paths.length > 0,
    staleTime: 4 * 60 * 1000,
    refetchInterval: 4 * 60 * 1000,
    refetchOnWindowFocus: "always",
    // Object URLs only live in this page, so they must never be restored from the offline cache.
    meta: { persist: false },
    queryFn: async (): Promise<Record<string, string>> => {
      const queued = await queuedPhotoUrls(paths).catch(() => ({} as Record<string, string>));
      const remotePaths = paths.filter((path) => !queued[path]);
      const failed = await downloadPhotos(remotePaths);
      const map: Record<string, string> = {};
      for (const path of remotePaths) {
        const url = photoUrlCache.get(path);
        if (url) map[path] = url;
      }
      if (failed > 0 && Object.keys(map).length === 0 && Object.keys(queued).length === 0) {
        throw new Error("Fotky se nepodařilo načíst");
      }
      return { ...map, ...queued };
    },
  });
}

export function notify(title: string, body: string) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  if (document.visibilityState === "visible") return;
  try {
    new Notification(title, { body, icon: "/icon-192.png" });
  } catch { /* ignore */ }
}

export async function askNotificationPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  return await Notification.requestPermission();
}

export function formatRelative(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "právě teď";
  if (min < 60) return `${min} min`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "včera";
  if (days < 7) return `${days} dny`;
  return new Date(iso).toLocaleDateString("cs-CZ", { day: "numeric", month: "long" });
}

export function useEvents(enabled: boolean) {
  return useQuery({
    queryKey: ["events"],
    enabled,
    queryFn: async (): Promise<CoupleEvent[]> => {
      const { data, error } = await supabase.from("events").select("*").order("starts_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as CoupleEvent[];
    },
  });
}

export function useWishes(enabled: boolean) {
  return useQuery({
    queryKey: ["wishes"],
    enabled,
    queryFn: async (): Promise<Wish[]> => {
      const { data, error } = await supabase.from("wishes").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Wish[];
    },
  });
}

export function countdownDays(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  return Math.ceil(diff / 86400000);
}

export function downloadIcs(event: CoupleEvent) {
  const start = new Date(event.starts_at);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const day = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const esc = (s: string) => s.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
  const when = event.all_day
    ? [`DTSTART;VALUE=DATE:${day(start)}`, `DTEND;VALUE=DATE:${day(new Date(start.getTime() + 86400000))}`]
    : [`DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`];
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Pro Tebe//CS", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${event.id}@protebe`, `DTSTAMP:${stamp(new Date())}`, ...when, `SUMMARY:${esc(event.title)}`,
    ...(event.notes ? [`DESCRIPTION:${esc(event.notes)}`] : []),
    ...(event.remind_minutes >= 0 ? ["BEGIN:VALARM", `TRIGGER:-PT${Math.max(event.remind_minutes, 1)}M`, "ACTION:DISPLAY", `DESCRIPTION:${esc(event.title)}`, "END:VALARM"] : []),
    "END:VEVENT", "END:VCALENDAR",
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${event.title.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40) || "udalost"}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* ---------------- Mutations ---------------- */

export function useSendMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      me,
      body,
      replyTo,
      imagePath,
      notice,
    }: { me: PartnerId; body: string; replyTo?: string | null; imagePath?: string | null; notice?: OfflineNotice }) => {
      return saveOrQueue({
        table: "messages",
        action: "insert",
        row: { id: crypto.randomUUID(), author: me, body, reply_to: replyTo ?? null, image_path: imagePath ?? null },
        ...(notice ? { notice } : {}),
      });
    },
    onMutate: async (newMsg) => {
      await queryClient.cancelQueries({ queryKey: ["messages"] });
      const previous = queryClient.getQueryData<ChatMessage[]>(["messages"]);
      queryClient.setQueryData(["messages"], (old: ChatMessage[] = []) => [
        ...old,
        {
          id: "temp-" + Date.now(),
          author: newMsg.me,
          body: newMsg.body,
          created_at: new Date().toISOString(),
          read_at: null,
          reply_to: newMsg.replyTo ?? null,
          reaction: null,
          reaction_by: null,
          image_path: newMsg.imagePath ?? null,
        },
      ]);
      return { previous };
    },
    onError: (err, newMsg, context) => {
      queryClient.setQueryData(["messages"], context?.previous);
    },
    onSuccess: (result) => {
      if (!result.queued) queryClient.invalidateQueries({ queryKey: ["messages"] });
    },
  });
}

export function useReactToMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ me, id, reaction }: { me: PartnerId; id: string; reaction: string | null }) => {
      return saveOrQueue({
        table: "messages",
        action: "update",
        row: { reaction, reaction_by: reaction ? me : null },
        match: { id },
      });
    },
    onMutate: async ({ me, id, reaction }) => {
      await queryClient.cancelQueries({ queryKey: ["messages"] });
      const previous = queryClient.getQueryData<ChatMessage[]>(["messages"]);
      queryClient.setQueryData(["messages"], (old: ChatMessage[] = []) =>
        (old || []).map((m) =>
          m.id === id ? { ...m, reaction, reaction_by: reaction ? me : null } : m,
        ),
      );
      return { previous };
    },
    onError: (err, vars, context) => {
      queryClient.setQueryData(["messages"], context?.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["messages"] });
    },
  });
}

export function useMarkMessagesRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ me: _me, ids }: { me: PartnerId, ids: string[] }) => {
      return saveOrQueue({
        table: "messages",
        action: "update",
        row: { read_at: new Date().toISOString() },
        matchIn: { column: "id", values: ids },
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["messages"] });
    },
  });
}

export function useSendKiss() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ me, kind }: { me: PartnerId, kind: string }) => {
      return saveOrQueue({
        table: "kisses",
        action: "insert",
        row: { id: crypto.randomUUID(), author: me, kind },
        notice: {
          me,
          title: `${me === "frantisek" ? "František" : "Michaela"} na tebe myslí 💋`,
          body: kind === "hug" ? "Posílám ti objetí" : kind === "poke" ? "Šťouchám do tebe" : "Posílám ti pusinku",
          tag: "kiss",
        },
      });
    },
    onMutate: async (newKiss) => {
      await queryClient.cancelQueries({ queryKey: ["kisses"] });
      const previous = queryClient.getQueryData<Kiss[]>(["kisses"]);
      queryClient.setQueryData(["kisses"], (old: Kiss[] = []) => [
        { id: "temp-" + Date.now(), author: newKiss.me, kind: newKiss.kind, created_at: new Date().toISOString() },
        ...(old || []).slice(0, 29)
      ]);
      return { previous };
    },
    onError: (err, newKiss, context) => {
      queryClient.setQueryData(["kisses"], context?.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["kisses"] });
    },
  });
}

export function useToggleEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (event: CoupleEvent) => {
      const { error } = await supabase.from("events").update({ done: !event.done }).eq("id", event.id);
      if (error) throw error;
    },
    onMutate: async (updated) => {
      await queryClient.cancelQueries({ queryKey: ["events"] });
      const previous = queryClient.getQueryData<CoupleEvent[]>(["events"]);
      queryClient.setQueryData(["events"], (old: CoupleEvent[] = []) =>
        old.map(e => e.id === updated.id ? { ...e, done: !e.done } : e)
      );
      return { previous };
    },
    onError: (err, updated, context) => {
      queryClient.setQueryData(["events"], context?.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });
}

export function useDeleteEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("events").delete().eq("id", id);
      if (error) throw error;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });
}

export function useToggleWish() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (wish: Wish) => {
      return saveOrQueue({
        table: "wishes",
        action: "update",
        row: { done: !wish.done, done_at: wish.done ? null : new Date().toISOString() },
        match: { id: wish.id },
      });
    },
    onMutate: async (updated) => {
      await queryClient.cancelQueries({ queryKey: ["wishes"] });
      const previous = queryClient.getQueryData<Wish[]>(["wishes"]);
      queryClient.setQueryData(["wishes"], (old: Wish[] = []) =>
        old.map(w => w.id === updated.id ? { ...w, done: !w.done, done_at: w.done ? null : new Date().toISOString() } : w)
      );
      return { previous };
    },
    onError: (err, updated, context) => {
      queryClient.setQueryData(["wishes"], context?.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["wishes"] });
    },
  });
}

export function useDeleteWish() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => saveOrQueue({ table: "wishes", action: "delete", match: { id } }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["wishes"] });
      const previous = queryClient.getQueryData<Wish[]>(["wishes"]);
      queryClient.setQueryData<Wish[]>(["wishes"], (old = []) => old.filter((wish) => wish.id !== id));
      return { previous };
    },
    onError: (_error, _id, context) => queryClient.setQueryData(["wishes"], context?.previous),
  });
}

export function useAddEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (event: Pick<CoupleEvent, "title" | "notes" | "starts_at" | "all_day" | "kind" | "remind_minutes" | "author">) => {
      const { data, error } = await supabase.from("events").insert(event).select().single();
      if (error) throw error;
      return data;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });
}

export function useAddWish() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (wish: Pick<Wish, "title" | "author"> & { note?: string | null; visibility?: string; reveal_at?: string | null; notice?: OfflineNotice }) => {
      const { notice, ...values } = wish;
      return saveOrQueue({ table: "wishes", action: "insert", row: { ...values, id: crypto.randomUUID() }, ...(notice ? { notice } : {}) });
    },
    onMutate: async (wish) => {
      await queryClient.cancelQueries({ queryKey: ["wishes"] });
      const previous = queryClient.getQueryData<Wish[]>(["wishes"]);
      const { notice: _notice, ...values } = wish;
      queryClient.setQueryData<Wish[]>(["wishes"], (old = []) => [
        offlineRow("wishes", values, `temp-${crypto.randomUUID()}`, new Date().toISOString()) as unknown as Wish,
        ...old,
      ]);
      return { previous };
    },
    onError: (_error, _wish, context) => queryClient.setQueryData(["wishes"], context?.previous),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["wishes"] });
    },
  });
}
