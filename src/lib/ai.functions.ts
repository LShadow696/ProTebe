import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL = "google/gemini-3.8-flash";

interface ChatContent {
  type: "text" | "image_url";
  text?: string;
  image_url?: { url: string };
}

async function callGateway(messages: { role: string; content: string | ChatContent[] }[]) {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) throw new Error("AI není nastavené (chybí klíč).");

  const res = await fetch(GATEWAY, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Lovable-API-Key": key,
      "X-Lovable-AIG-SDK": "fetch",
    },
    body: JSON.stringify({ model: MODEL, messages }),
  });

  if (!res.ok) {
    const text = await res.text();
    if (res.status === 402) throw new Error("Vyčerpané AI kredity.");
    if (res.status === 429) throw new Error("Moment, AI je zaneprázdněná. Zkus to za chvíli.");
    throw new Error(`AI se nepovedla (${res.status}): ${text.slice(0, 200)}`);
  }

  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = json.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("AI neposlala žádnou odpověď.");
  return content;
}

/** Krátký popisek a odhad místa podle obsahu fotografie. */
export const photoDetails = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { imageUrl: string }) => {
    const url = String(input?.imageUrl ?? "");
    if (!url.startsWith("data:image/")) throw new Error("Neplatná fotka.");
    return { imageUrl: url };
  })
  .handler(async ({ data }) => {
    const result = await callGateway([
      {
        role: "system",
        content:
          "Prohlédni fotografii páru František a Michaela. Vymysli krátký romantický český popisek " +
          "o maximálně 8 slovech a odhadni viditelné místo. Nehádej konkrétní podnik ani město, pokud není jasně rozpoznatelné. " +
          "Vrať přesně jeden řádek ve formátu: popisek | místo. Pokud místo nelze poznat, napiš za oddělovač Neznámé místo.",
      },
      {
        role: "user",
        content: [
          { type: "text", text: "Navrhni popisek a urči místo této fotky:" },
          { type: "image_url", image_url: { url: data.imageUrl } },
        ],
      },
    ]);

    const [captionRaw = "Náš společný moment", locationRaw = "Neznámé místo"] = result.split("|");
    return {
      caption: captionRaw.trim().replace(/^["'„“]|["'“”]$/g, "").slice(0, 120),
      location: locationRaw.trim().replace(/^["'„“]|["'“”]$/g, "").slice(0, 120),
    };
  });
