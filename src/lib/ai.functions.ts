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

/** Nápady na rande pro nás dva. */
export const dateIdeas = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { mood?: string | undefined }) => ({
    mood: input?.mood ? String(input.mood).slice(0, 120) : "",
  }))
  .handler(async ({ data }) => {
    const today = new Date().toLocaleDateString("cs-CZ", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    const text = await callGateway([
      {
        role: "system",
        content:
          "Jsi romantický pomocník pro pár František (Fanda) a Michaela (Míša) z Česka. " +
          "Odpovídej výhradně česky, hřejivě a konkrétně. Vrať přesně 3 nápady na rande. " +
          "Každý nápad na jednom řádku ve formátu: název — jedna krátká věta proč. " +
          "Žádné číslování, žádné nadpisy, žádné odrážky.",
      },
      {
        role: "user",
        content: `Dnes je ${today}.${data.mood ? ` Nálada nebo přání: ${data.mood}.` : ""} Dej nám 3 nápady na rande.`,
      },
    ]);

    const ideas = text
      .split("\n")
      .map((line) => line.replace(/^\s*[-*\d.)]+\s*/, "").trim())
      .filter((line) => line.length > 3)
      .slice(0, 3);

    return { ideas };
  });

export interface TextIdea {
  title: string;
  why: string;
  kind: "date" | "wish";
}

/**
 * Nápady z libovolného textu, který uživatel zadá nebo vloží
 * (nálada, poznámky, úryvek konverzace, seznam přání…).
 */
export const ideasFromText = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { text: string }) => {
    const text = String(input?.text ?? "").trim();
    if (text.length < 2) throw new Error("Napiš nebo vlož trochu víc textu.");
    return { text: text.slice(0, 4000) };
  })
  .handler(async ({ data }) => {
    const today = new Date().toLocaleDateString("cs-CZ", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });

    const raw = await callGateway([
      {
        role: "system",
        content:
          "Jsi romantický pomocník páru František (Fanda) a Michaela (Míša) z Česka. " +
          "Uživatel ti pošle libovolný text — náladu, poznámky, plány, úryvek konverzace nebo seznam. " +
          "Pečlivě si ten text přečti, vytáhni z něj to podstatné a navrhni 4 až 6 konkrétních nápadů, " +
          "které z toho textu opravdu vycházejí (ne obecné rady). " +
          "Odpovídej výhradně česky, hřejivě a konkrétně. " +
          "Každý nápad na jednom řádku přesně ve formátu: název | krátká věta proč | rande NEBO přání. " +
          "Použij „rande“, když jde o společnou aktivitu s časem, a „přání“, když jde o věc, dárek nebo úkol. " +
          "Žádné číslování, nadpisy ani odrážky.",
      },
      {
        role: "user",
        content: `Dnes je ${today}. Text od nás:\n${data.text}`,
      },
    ]);

    const ideas: TextIdea[] = raw
      .split("\n")
      .map((line) => line.replace(/^\s*[-*\d.)]+\s*/, "").trim())
      .filter((line) => line.includes("|"))
      .map((line) => {
        const parts = line.split("|").map((p) => p.trim());
        const kindRaw = (parts[2] ?? "").toLowerCase();
        return {
          title: (parts[0] ?? "").slice(0, 90),
          why: (parts[1] ?? "").slice(0, 200),
          kind: kindRaw.startsWith("př") || kindRaw.startsWith("pr") ? "wish" : "date",
        } as TextIdea;
      })
      .filter((idea) => idea.title.length > 1)
      .slice(0, 6);

    if (ideas.length === 0) throw new Error("AI z toho textu nic nevytáhla, zkus to jinak.");
    return { ideas };
  });

/** Popisek k fotce. */
export const photoCaption = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { imageUrl: string }) => {
    const url = String(input?.imageUrl ?? "");
    if (!url.startsWith("data:image/")) throw new Error("Neplatná fotka.");
    return { imageUrl: url };
  })
  .handler(async ({ data }) => {
    const caption = await callGateway([
      {
        role: "system",
        content:
          "Vymysli krátký romantický český popisek k fotce páru František a Michaela. " +
          "Maximálně 8 slov, klidně s jedním emoji. Vrať jen samotný popisek bez uvozovek.",
      },
      {
        role: "user",
        content: [
          { type: "text", text: "Popisek k této fotce:" },
          { type: "image_url", image_url: { url: data.imageUrl } },
        ],
      },
    ]);

    return { caption: caption.replace(/^["'„“]|["'“”]$/g, "").slice(0, 120) };
  });
