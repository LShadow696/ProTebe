import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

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
  created_at: string;
}

export interface ChatMessage {
  id: string;
  author: PartnerId;
  body: string;
  read_at: string | null;
  created_at: string;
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

export function useIdentity() {
  const [identity, setIdentity] = useState<PartnerId | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setIdentity(readIdentity());
    setReady(true);
  }, []);

  const choose = (id: PartnerId) => {
    window.localStorage.setItem(IDENTITY_KEY, id);
    setIdentity(id);
  };

  return { identity, ready, choose };
}

/* ---------------- session (shared secret code) ---------------- */

export function useCoupleSession() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setSignedIn(!!data.session);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(!!session);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return signedIn;
}

export async function unlockWithCode(code: string) {
  const { error } = await supabase.auth.signInWithPassword({
    email: COUPLE_EMAIL,
    password: code.trim(),
  });
  return error ? { ok: false as const, message: error.message } : { ok: true as const };
}

/* ---------------- realtime-backed data ---------------- */

const TABLES = [
  "couple_settings",
  "moments",
  "messages",
  "kisses",
  "presence",
  "events",
  "wishes",
] as const;

export function useRealtimeSync(enabled: boolean) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled) return;

    const channel = supabase.channel("protebe-sync", {
        config: {
            presence: { key: 'couple' }
        }
    });

    TABLES.forEach((table) => {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        (payload) => {
          // Invalidate specific table queries
          queryClient.invalidateQueries({ queryKey: [table] });
        },
      );
    });

    channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
            // Refetch everything once to ensure we didn't miss anything while disconnected
            TABLES.forEach(table => queryClient.invalidateQueries({ queryKey: [table] }));
        }
    });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [enabled, queryClient]);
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
  return useMemo(() => {
    const fallbackA: PartnerInfo = {
      name: "František",
      fullName: "František Kalášek",
      nickname: "Fanda",
      facebookUrl: "https://www.facebook.com/pwnz.qq/",
      instagramUrl: "https://www.instagram.com/pwnz.qq",
      avatarUrl: "",
    };
    const fallbackB: PartnerInfo = {
      name: "Michaela",
      fullName: "Michaela Dřínková",
      nickname: "Míša",
      facebookUrl: "https://www.facebook.com/mishel.drink",
      instagramUrl: "",
      avatarUrl: "",
    };
    return {
      frantisek: { ...fallbackA, ...(settings?.partner_a ?? {}) },
      michaela: { ...fallbackB, ...(settings?.partner_b ?? {}) },
    } as Record<PartnerId, PartnerInfo>;
  }, [settings]);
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
        .order("created_at", { ascending: true })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as unknown as ChatMessage[];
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
        .limit(30);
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
    
    const beat = async () => {
      try {
        await supabase
          .from("presence")
          .upsert({ partner: me, last_seen: new Date().toISOString() });
      } catch (e) {
        // Ignore heartbeat errors
      }
    };

    beat();
    const timer = setInterval(beat, 45000);
    
    const onFocus = () => {
        if (document.visibilityState === "visible") beat();
    };
    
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
  // If last seen in last 90 seconds, consider online
  return Date.now() - new Date(row.last_seen).getTime() < 90000;
}

/* ---------------- signed photo urls ---------------- */

export function useSignedUrls(paths: string[]) {
  const key = paths.join("|");
  return useQuery({
    queryKey: ["signed-urls", key],
    enabled: paths.length > 0,
    staleTime: 45 * 60 * 1000,
    queryFn: async (): Promise<Record<string, string>> => {
      const { data, error } = await supabase.storage
        .from(BUCKET)
        .createSignedUrls(paths, 60 * 60);
      if (error) throw error;
      const map: Record<string, string> = {};
      (data ?? []).forEach((item) => {
        if (item.path && item.signedUrl) map[item.path] = item.signedUrl;
      });
      return map;
    },
  });
}

/* ---------------- notifications ---------------- */

export function notify(title: string, body: string) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  if (document.visibilityState === "visible") return;
  try {
    new Notification(title, { body, icon: "/icon-192.png" });
  } catch {
    /* ignore */
  }
}

export async function askNotificationPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  return await Notification.requestPermission();
}

/* ---------------- misc ---------------- */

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
  return new Date(iso).toLocaleDateString("cs-CZ", {
    day: "numeric",
    month: "long",
  });
}

/* ---------------- kalendář a přání ---------------- */

export function useEvents(enabled: boolean) {
  return useQuery({
    queryKey: ["events"],
    enabled,
    queryFn: async (): Promise<CoupleEvent[]> => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .order("starts_at", { ascending: true });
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
      const { data, error } = await supabase
        .from("wishes")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Wish[];
    },
  });
}

/** Odpočet do dalšího nadcházejícího dne. */
export function countdownDays(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  return Math.ceil(diff / 86400000);
}

/** Vytvoří .ics soubor, který si telefon přidá do svého kalendáře. */
export function downloadIcs(event: CoupleEvent) {
  const start = new Date(event.starts_at);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const day = (d: Date) =>
    `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const esc = (s: string) => s.replace(/([,;\\])/g, "\\").replace(/\n/g, "\\n");

  const when = event.all_day
    ? [`DTSTART;VALUE=DATE:${day(start)}`, `DTEND;VALUE=DATE:${day(new Date(start.getTime() + 86400000))}`]
    : [`DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`];

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Pro Tebe//CS",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${event.id}@protebe`,
    `DTSTAMP:${stamp(new Date())}`,
    ...when,
    `SUMMARY:${esc(event.title)}`,
    ...(event.notes ? [`DESCRIPTION:${esc(event.notes)}`] : []),
    ...(event.remind_minutes >= 0
      ? [
          "BEGIN:VALARM",
          `TRIGGER:-PT${Math.max(event.remind_minutes, 1)}M`,
          "ACTION:DISPLAY",
          `DESCRIPTION:${esc(event.title)}`,
          "END:VALARM",
        ]
      : []),
    "END:VEVENT",
    "END:VCALENDAR",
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

/* ---------------- Mutations with Optimistic UI ---------------- */

export function useSendMessage() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ me, body }: { me: PartnerId, body: string }) => {
            const { data, error } = await supabase.from("messages").insert({ author: me, body }).select().single();
            if (error) throw error;
            return data;
        },
        onMutate: async (newMessage) => {
            await queryClient.cancelQueries({ queryKey: ['messages'] });
            const previousMessages = queryClient.getQueryData<ChatMessage[]>(['messages']);
            queryClient.setQueryData(['messages'], (old: ChatMessage[] = []) => [
                ...old,
                {
                    id: 'temp-' + Date.now(),
                    author: newMessage.me,
                    body: newMessage.body,
                    created_at: new Date().toISOString(),
                    read_at: null
                }
            ]);
            return { previousMessages };
        },
        onError: (err, newMessage, context) => {
            queryClient.setQueryData(['messages'], context?.previousMessages);
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['messages'] });
        }
    });
}

export function useSendKiss() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ me, kind }: { me: PartnerId, kind: string }) => {
            const { data, error } = await supabase.from("kisses").insert({ author: me, kind }).select().single();
            if (error) throw error;
            return data;
        },
        onMutate: async (newKiss) => {
            await queryClient.cancelQueries({ queryKey: ['kisses'] });
            const previousKisses = queryClient.getQueryData<Kiss[]>(['kisses']);
            queryClient.setQueryData(['kisses'], (old: Kiss[] = []) => [
                {
                    id: 'temp-' + Date.now(),
                    author: newKiss.me,
                    kind: newKiss.kind,
                    created_at: new Date().toISOString(),
                },
                ...(old || []).slice(0, 29)
            ]);
            return { previousKisses };
        },
        onError: (err, newKiss, context) => {
            queryClient.setQueryData(['kisses'], context?.previousKisses);
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['kisses'] });
        }
    });
}

export function useToggleWish() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (wish: Wish) => {
            const { error } = await supabase
                .from("wishes")
                .update({ done: !wish.done, done_at: wish.done ? null : new Date().toISOString() })
                .eq("id", wish.id);
            if (error) throw error;
        },
        onMutate: async (updatedWish) => {
            await queryClient.cancelQueries({ queryKey: ['wishes'] });
            const previousWishes = queryClient.getQueryData<Wish[]>(['wishes']);
            queryClient.setQueryData(['wishes'], (old: Wish[] = []) => 
                old.map(w => w.id === updatedWish.id ? { ...w, done: !w.done, done_at: w.done ? null : new Date().toISOString() } : w)
            );
            return { previousWishes };
        },
        onError: (err, updatedWish, context) => {
            queryClient.setQueryData(['wishes'], context?.previousWishes);
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['wishes'] });
        }
    });
}

export function useToggleEvent() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (event: CoupleEvent) => {
            const { error } = await supabase.from("events").update({ done: !event.done }).eq("id", event.id);
            if (error) throw error;
        },
        onMutate: async (updatedEvent) => {
            await queryClient.cancelQueries({ queryKey: ['events'] });
            const previousEvents = queryClient.getQueryData<CoupleEvent[]>(['events']);
            queryClient.setQueryData(['events'], (old: CoupleEvent[] = []) => 
                old.map(e => e.id === updatedEvent.id ? { ...e, done: !e.done } : e)
            );
            return { previousEvents };
        },
        onError: (err, updatedEvent, context) => {
            queryClient.setQueryData(['events'], context?.previousEvents);
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['events'] });
        }
    });
}
