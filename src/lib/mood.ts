import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { PartnerId } from "@/lib/couple";
import { saveOrQueue } from "@/lib/offline-queue";

export type MoodId = "love" | "happy" | "calm" | "tired" | "sad" | "stressed";

export const MOODS: Record<MoodId, { emoji: string; label: string }> = {
  love: { emoji: "🥰", label: "Zamilovaně" },
  happy: { emoji: "😊", label: "Skvěle" },
  calm: { emoji: "😌", label: "V klidu" },
  tired: { emoji: "😴", label: "Unaveně" },
  sad: { emoji: "🥺", label: "Smutně" },
  stressed: { emoji: "😣", label: "Ve stresu" },
};

export interface MoodRow {
  partner: PartnerId;
  mood: MoodId;
  updated_at: string;
}

/** A mood only counts for the day it was set (Prague time). */
export function isToday(iso: string) {
  const f = (d: Date) => d.toLocaleDateString("cs-CZ", { timeZone: "Europe/Prague" });
  return f(new Date(iso)) === f(new Date());
}

export function useMoods(enabled: boolean) {
  return useQuery({
    queryKey: ["moods"],
    enabled,
    queryFn: async (): Promise<MoodRow[]> => {
      const { data, error } = await supabase.from("moods").select("*");
      if (error) throw error;
      return (data ?? []) as unknown as MoodRow[];
    },
  });
}

export function useSetMood() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ partner, mood }: { partner: PartnerId; mood: MoodId }) => {
      return saveOrQueue({
        table: "moods",
        action: "upsert",
        row: { partner, mood, updated_at: new Date().toISOString() },
        notice: {
          me: partner,
          title: `${partner === "frantisek" ? "František" : "Michaela"} se dnes cítí ${MOODS[mood].label.toLowerCase()} ${MOODS[mood].emoji}`,
          body: "Otevři aplikaci a dej vědět, jak se máš ty",
          tag: "mood",
        },
      });
    },
    onMutate: async ({ partner, mood }) => {
      await qc.cancelQueries({ queryKey: ["moods"] });
      const previous = qc.getQueryData<MoodRow[]>(["moods"]);
      qc.setQueryData<MoodRow[]>(["moods"], (old = []) => [
        ...old.filter((r) => r.partner !== partner),
        { partner, mood, updated_at: new Date().toISOString() },
      ]);
      return { previous };
    },
    onError: (_error, _variables, context) => {
      qc.setQueryData(["moods"], context?.previous ?? []);
    },
    onSuccess: (result) => { if (!result.queued) qc.invalidateQueries({ queryKey: ["moods"] }); },
  });
}

/** Tints the whole app by setting data-mood on <html>. */
export function useMoodTheme(mood: MoodId | null) {
  useEffect(() => {
    const el = document.documentElement;
    if (mood) el.dataset['mood'] = mood;
    else delete el.dataset['mood'];
  }, [mood]);
}
