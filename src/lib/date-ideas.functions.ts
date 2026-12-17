import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { dateBriefSchema } from "./date-idea-rules";

export const suggestDateIdeas = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => dateBriefSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: member, error } = await context.supabase.rpc("is_couple_member", { _user_id: context.userId });
    if (error || !member) throw new Error("Nemáš oprávnění používat plánovač rande.");
    const { generateDateIdeas } = await import("./date-ideas.server");
    return generateDateIdeas(data);
  });