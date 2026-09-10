import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_events",
  title: "Read shared plans",
  description:
    "List the couple's shared calendar entries and plans, soonest first.",
  inputSchema: {
    upcomingOnly: z
      .boolean()
      .describe("Only entries starting from now on (default true).")
      .optional(),
    limit: z
      .number()
      .int()
      .describe("How many entries to return (1-50, default 20).")
      .optional(),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ upcomingOnly, limit }, ctx) => {
    if (!ctx.isAuthenticated())
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const take = Math.min(Math.max(limit ?? 20, 1), 50);
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("events")
      .select("id, title, notes, starts_at, all_day, kind, author, done, remind_minutes")
      .order("starts_at", { ascending: true })
      .limit(take);
    if (upcomingOnly !== false) query = query.gte("starts_at", new Date().toISOString());
    const { data, error } = await query;
    if (error)
      return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { events: data ?? [] },
    };
  },
});
