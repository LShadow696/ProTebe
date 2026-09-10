import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "send_message",
  title: "Send a message",
  description:
    "Send a message into the couple's shared conversation. It appears instantly in the app.",
  inputSchema: {
    author: z
      .enum(["frantisek", "michaela"])
      .describe("Which partner is sending the message."),
    body: z.string().describe("Message text."),
  },
  annotations: { readOnlyHint: false, openWorldHint: false },
  handler: async ({ author, body }, ctx) => {
    if (!ctx.isAuthenticated())
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const text = body.trim();
    if (!text)
      return { content: [{ type: "text", text: "Message body is empty" }], isError: true };
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("messages")
      .insert({ author, body: text })
      .select("id, author, body, created_at")
      .single();
    if (error)
      return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: `Sent: ${data.body}` }],
      structuredContent: { message: data },
    };
  },
});
