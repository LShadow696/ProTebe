import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_wishes",
  title: "Read the shared wishlist",
  description: "List the couple's shared wishlist items, newest first.",
  inputSchema: {
    openOnly: z.boolean().describe("Only items not done yet.").optional(),
    limit: z
      .number()
      .int()
      .describe("How many items to return (1-50, default 20).")
      .optional(),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ openOnly, limit }, ctx) => {
    if (!ctx.isAuthenticated())
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const take = Math.min(Math.max(limit ?? 20, 1), 50);
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("wishes")
      .select("id, title, note, author, done, done_at, created_at")
      .order("created_at", { ascending: false })
      .limit(take);
    if (openOnly) query = query.eq("done", false);
    const { data, error } = await query;
    if (error)
      return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { wishes: data ?? [] },
    };
  },
});
