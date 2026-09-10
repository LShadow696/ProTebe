import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_moments",
  title: "Read shared photo moments",
  description:
    "List the couple's saved photo moments with caption, place and author, newest first. Photo files are not returned.",
  inputSchema: {
    limit: z
      .number()
      .int()
      .describe("How many moments to return (1-50, default 20).")
      .optional(),
    favoritesOnly: z
      .boolean()
      .describe("Return only moments marked as favorite.")
      .optional(),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit, favoritesOnly }, ctx) => {
    if (!ctx.isAuthenticated())
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const take = Math.min(Math.max(limit ?? 20, 1), 50);
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("moments")
      .select("id, caption, location, author, favorite, created_at")
      .order("created_at", { ascending: false })
      .limit(take);
    if (favoritesOnly) query = query.eq("favorite", true);
    const { data, error } = await query;
    if (error)
      return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { moments: data ?? [] },
    };
  },
});
