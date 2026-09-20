import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "create_event",
  title: "Add a shared plan",
  description:
    "Add an entry to the couple's shared calendar. Both partners see it immediately.",
  inputSchema: {
    author: z.enum(["frantisek", "michaela"]).describe("Which partner adds the plan."),
    title: z.string().describe("Short title of the plan."),
    startsAt: z
      .string()
      .describe("Start time as an ISO 8601 timestamp, e.g. 2026-09-20T18:30:00Z."),
    notes: z.string().describe("Optional details.").optional(),
    allDay: z.boolean().describe("True for an all-day entry.").optional(),
    kind: z
      .enum(["event", "reminder", "countdown", "date", "anniversary", "task"])
      .describe("Type of entry (default event).")
      .optional(),
    remindMinutes: z
      .number()
      .int()
      .describe("Minutes before the start to send a notification (0 = no reminder).")
      .optional(),
  },
  annotations: { readOnlyHint: false, openWorldHint: false },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated())
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const title = input.title.trim();
    if (!title)
      return { content: [{ type: "text", text: "Title is empty" }], isError: true };
    const starts = new Date(input.startsAt);
    if (Number.isNaN(starts.getTime()))
      return { content: [{ type: "text", text: "startsAt is not a valid date" }], isError: true };
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("events")
      .insert({
        author: input.author,
        title,
        notes: input.notes?.trim() || null,
        starts_at: starts.toISOString(),
        all_day: input.allDay ?? false,
        kind: input.kind ?? "event",
        remind_minutes: Math.min(Math.max(input.remindMinutes ?? 60, 0), 10080),
      })
      .select("id, title, starts_at, kind, remind_minutes")
      .single();
    if (error)
      return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: `Added: ${data.title} (${data.starts_at})` }],
      structuredContent: { event: data },
    };
  },
});
