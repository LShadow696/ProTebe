import { defineTool } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "relationship_summary",
  title: "Relationship overview",
  description:
    "Overview of the couple: partner names, start date, days together, counts of moments, messages, kisses, open wishes and upcoming plans.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    if (!ctx.isAuthenticated())
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const supabase = supabaseForUser(ctx);
    const nowIso = new Date().toISOString();

    const [settings, moments, messages, kisses, wishes, events] = await Promise.all([
      supabase.from("couple_settings").select("start_date, partner_a, partner_b").maybeSingle(),
      supabase.from("moments").select("*", { count: "exact", head: true }),
      supabase.from("messages").select("*", { count: "exact", head: true }),
      supabase.from("kisses").select("*", { count: "exact", head: true }),
      supabase.from("wishes").select("*", { count: "exact", head: true }).eq("done", false),
      supabase
        .from("events")
        .select("*", { count: "exact", head: true })
        .gte("starts_at", nowIso),
    ]);

    if (settings.error)
      return { content: [{ type: "text", text: settings.error.message }], isError: true };

    const startDate = settings.data?.start_date ?? null;
    const daysTogether = startDate
      ? Math.max(
          0,
          Math.floor((Date.now() - new Date(startDate).getTime()) / 86_400_000),
        )
      : null;

    const summary = {
      startDate,
      daysTogether,
      partnerA: settings.data?.partner_a ?? null,
      partnerB: settings.data?.partner_b ?? null,
      counts: {
        moments: moments.count ?? 0,
        messages: messages.count ?? 0,
        kisses: kisses.count ?? 0,
        openWishes: wishes.count ?? 0,
        upcomingEvents: events.count ?? 0,
      },
    };

    return {
      content: [{ type: "text", text: JSON.stringify(summary) }],
      structuredContent: summary,
    };
  },
});
