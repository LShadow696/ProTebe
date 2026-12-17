import { z } from "zod";

export const dateBriefSchema = z.object({
  budget: z.number().int().min(0).max(100000),
  minutes: z.number().int().min(30).max(720),
  interests: z.string().trim().min(1).max(400),
  location: z.string().trim().max(100),
  setting: z.enum(["any", "home", "outside"]),
}).strict();
export type DateBrief = z.infer<typeof dateBriefSchema>;

const ideaSchema = z.object({
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(600),
  steps: z.array(z.string().trim().min(1).max(160)).min(2).max(4),
  estimatedCost: z.number().int().min(0),
  minutes: z.number().int().min(15),
}).strict();
export type DateIdea = z.infer<typeof ideaSchema>;

export function parseDateIdeas(text: string, brief: DateBrief): DateIdea[] {
  const result = z.object({ ideas: z.array(ideaSchema).length(3) }).strict().parse(JSON.parse(text));
  if (result.ideas.some((idea) => idea.estimatedCost > brief.budget || idea.minutes > brief.minutes)) {
    throw new Error("Suggestions exceeded the requested budget or time.");
  }
  return result.ideas;
}

export function dateIdeaDraft(idea: DateIdea) {
  return {
    title: idea.title,
    notes: `${idea.description}\n\n${idea.steps.map((step, index) => `${index + 1}. ${step}`).join("\n")}\n\nOdhad pro dva: ${idea.estimatedCost} Kč · ${idea.minutes} minut. Ceny a dostupnost ověřte předem.`,
  };
}