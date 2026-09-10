import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "create_wish",
  title: "Add a wish",
  description: "Add an item to the couple's shared wishlist.",
  inputSchema: {
    author: z.enum(["frantisek", "michaela"]).describe("Which partner adds the wish."),
    title: z.string().describe("Short title of the wish."),
    note: z.string().describe("Optional details.").optional(),
  },
  annotations: { readOnlyHint: false, openWorldHint: false },
  handler: async ({ author, title, note }, ctx) => {
    if (!ctx.isAuthenticated())
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const clean = title.trim();
    if (!clean)
      return { content: [{ type: "text", text: "Title is empty" }], isError: true };
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("wishes")
      .insert({ author, title: clean, note: note?.trim() || null })
      .select("id, title, note, author, done, created_at")
      .single();
    if (error)
      return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: `Added wish: ${data.title}` }],
      structuredContent: { wish: data },
    };
  },
});
