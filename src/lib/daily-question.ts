import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { PartnerId } from "@/lib/couple";
import { saveOrQueue } from "@/lib/offline-queue";

export const QUESTIONS = [
  "Co tě dnes nejvíc potěšilo?",
  "Na jakou naši společnou vzpomínku dnes myslíš?",
  "Co bys chtěl/a, abychom spolu zažili tento měsíc?",
  "Za co jsi mi dnes vděčný/á?",
  "Kdy ses se mnou naposledy cítil/a nejvíc v bezpečí?",
  "Jaké místo bychom měli spolu navštívit?",
  "Co na mně máš nejradši?",
  "Jaká písnička ti mě připomíná?",
  "Co tě dnes trochu potrápilo?",
  "Jak by vypadal náš dokonalý víkend?",
  "Co nového by ses chtěl/a naučit?",
  "Jaký malý zvyk na nás dvou miluješ?",
  "Kdy ses naposledy smál/a tak, že tě bolelo břicho?",
  "Co bys mi chtěl/a dnes říct a ještě jsi neřekl/a?",
  "Jaké jídlo bychom si měli spolu uvařit?",
  "Co tě na naší první schůzce překvapilo?",
  "Čím tě můžu zítra udělat šťastnějším/šťastnější?",
  "Jaký sen máš na příští rok?",
  "Která chvilka tohoto týdne byla nejlepší?",
  "Co je pro tebe v lásce nejdůležitější?",
  "Kam bychom jeli, kdyby peníze nehrály roli?",
] as const;

/** Today's date in Prague as YYYY-MM-DD. */
export function todayKey(d = new Date()) {
  return d.toLocaleDateString("sv-SE", { timeZone: "Europe/Prague" });
}

export function questionFor(day: string): string {
  const n = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
  return QUESTIONS[((n % QUESTIONS.length) + QUESTIONS.length) % QUESTIONS.length] ?? QUESTIONS[0];
}

export interface DailyAnswer {
  day: string;
  partner: PartnerId;
  answer: string;
  updated_at: string;
}

export function useDailyAnswers(enabled: boolean) {
  return useQuery({
    queryKey: ["daily_answers"],
    enabled,
    queryFn: async (): Promise<DailyAnswer[]> => {
      const { data, error } = await supabase
        .from("daily_answers")
        .select("*")
        .order("day", { ascending: false })
        .limit(30);
      if (error) throw error;
      return (data ?? []) as unknown as DailyAnswer[];
    },
  });
}

export function useAnswerDaily() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: { day: string; partner: PartnerId; answer: string }) => {
      return saveOrQueue({
        table: "daily_answers",
        action: "upsert",
        row: { ...row, updated_at: new Date().toISOString() },
        notice: {
          me: row.partner,
          title: `${row.partner === "frantisek" ? "František" : "Michaela"} odpověděl/a na otázku dne 💭`,
          body: questionFor(row.day),
          tag: "daily-question",
        },
      });
    },
    onMutate: async (row) => {
      await qc.cancelQueries({ queryKey: ["daily_answers"] });
      const previous = qc.getQueryData<DailyAnswer[]>(["daily_answers"]);
      qc.setQueryData<DailyAnswer[]>(["daily_answers"], (old = []) => [
        { ...row, updated_at: new Date().toISOString() },
        ...old.filter((answer) => !(answer.day === row.day && answer.partner === row.partner)),
      ]);
      return { previous };
    },
    onError: (_error, _row, context) => qc.setQueryData(["daily_answers"], context?.previous),
    onSettled: () => qc.invalidateQueries({ queryKey: ["daily_answers"] }),
  });
}
