import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { PartnerId } from "@/lib/couple";

export interface Promise_ {
  id: string;
  title: string;
  note: string | null;
  author: PartnerId;
  status: "open" | "claimed" | "done";
  claimed_at: string | null;
  done_at: string | null;
  visibility: string;
  reveal_at: string | null;
  created_at: string;
}

export interface Plan {
  id: string;
  title: string;
  notes: string | null;
  starts_at: string;
  remind_minutes: number;
  reminded_day_at: string | null;
  reminded_at: string | null;
  started_notified_at: string | null;
  done: boolean;
  author: PartnerId;
  visibility: string;
  reveal_at: string | null;
  created_at: string;
}

export interface PlanItem {
  id: string;
  plan_id: string;
  kind: "wish" | "promise" | "dice" | "note";
  ref_id: string | null;
  text: string;
  author: PartnerId;
  created_at: string;
}

export interface NotificationPref {
  partner: PartnerId;
  category: string;
  enabled: boolean;
}

export function usePromises(enabled = true) {
  return useQuery({
    queryKey: ["promises"],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from("promises").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Promise_[];
    },
  });
}

export function usePlans(enabled = true) {
  return useQuery({
    queryKey: ["plans"],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from("plans").select("*").order("starts_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as Plan[];
    },
  });
}

export function usePlanItems(enabled = true) {
  return useQuery({
    queryKey: ["plan_items"],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from("plan_items").select("*").order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as PlanItem[];
    },
  });
}

export function useNotificationPrefs(enabled = true) {
  return useQuery({
    queryKey: ["notification_prefs"],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from("notification_prefs").select("partner, category, enabled");
      if (error) throw error;
      return (data ?? []) as unknown as NotificationPref[];
    },
  });
}

type Table = "promises" | "plans" | "plan_items" | "notification_prefs";

/** Generic insert / update / delete with list invalidation. */
export function useTableWrite(table: Table) {
  const queryClient = useQueryClient();
  const done = () => queryClient.invalidateQueries({ queryKey: [table] });
  const insert = useMutation({
    mutationFn: async (row: Record<string, unknown>) => {
      const { data, error } = await supabase.from(table).insert(row as never).select().single();
      if (error) throw error;
      return data as Record<string, unknown>;
    },
    onSettled: done,
  });
  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Record<string, unknown> }) => {
      const { error } = await supabase.from(table).update(patch as never).eq("id" as never, id as never);
      if (error) throw error;
    },
    onSettled: done,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(table).delete().eq("id" as never, id as never);
      if (error) throw error;
    },
    onSettled: done,
  });
  return { insert, update, remove };
}

export function useSetNotificationPref() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (pref: NotificationPref) => {
      const { error } = await supabase
        .from("notification_prefs")
        .upsert({ ...pref, updated_at: new Date().toISOString() }, { onConflict: "partner,category" });
      if (error) throw error;
    },
    onMutate: async (pref) => {
      await queryClient.cancelQueries({ queryKey: ["notification_prefs"] });
      const previous = queryClient.getQueryData<NotificationPref[]>(["notification_prefs"]);
      queryClient.setQueryData(["notification_prefs"], (old: NotificationPref[] = []) => [
        ...old.filter((p) => !(p.partner === pref.partner && p.category === pref.category)),
        pref,
      ]);
      return { previous };
    },
    onError: (_e, _p, ctx) => queryClient.setQueryData(["notification_prefs"], ctx?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["notification_prefs"] }),
  });
}

/** Adds a wish, promise or dice result to a plan. */
export function useAddToPlan() {
  const { insert } = useTableWrite("plan_items");
  return insert;
}

export function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatWhen(iso: string) {
  return new Date(iso).toLocaleString("cs-CZ", { weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
}
