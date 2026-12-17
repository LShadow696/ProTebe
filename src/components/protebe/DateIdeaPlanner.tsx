import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { suggestDateIdeas } from "@/lib/date-ideas.functions";
import { dateBriefSchema, type DateBrief, type DateIdea } from "@/lib/date-idea-rules";

const field = "mt-1 min-h-12 w-full rounded-xl border border-input bg-background/35 px-3 text-base outline-none focus:ring-2 focus:ring-ring";

export function DateIdeaPlanner({ onChoose }: { onChoose: (idea: DateIdea) => boolean }) {
  const [open, setOpen] = useState(false);
  const [budget, setBudget] = useState("500");
  const [minutes, setMinutes] = useState("120");
  const [interests, setInterests] = useState("");
  const [location, setLocation] = useState("");
  const [setting, setSetting] = useState<DateBrief["setting"]>("any");
  const [error, setError] = useState<string | null>(null);
  const [ideas, setIdeas] = useState<DateIdea[]>([]);
  const [chosen, setChosen] = useState<string | null>(null);
  const suggest = useServerFn(suggestDateIdeas);
  const generation = useMutation({
    mutationFn: (brief: DateBrief) => suggest({ data: brief }), retry: false,
    onSuccess: (result) => {
      setError(result.error);
      if (!result.error) { setIdeas(result.ideas); setChosen(null); }
    },
    onError: () => setError("Návrhy se nepodařilo načíst. Zkontroluj připojení a přihlášení. Zadání zůstalo zachované."),
  });

  const generate = () => {
    if (generation.isPending) return;
    const parsed = dateBriefSchema.safeParse({ budget: budget === "" ? NaN : Number(budget), minutes: minutes === "" ? NaN : Number(minutes), interests, location, setting });
    if (!parsed.success) { setError("Vyplň zájmy, rozpočet 0–100 000 Kč a čas 30–720 minut."); return; }
    if (!navigator.onLine) { setError("Pro návrhy od OpenAI se připoj k internetu. Ruční plán můžeš uložit i offline."); return; }
    setError(null);
    generation.mutate(parsed.data);
  };

  return (
    <div className="card-soft overflow-hidden rounded-2xl p-4">
      <Button type="button" variant="ghost" aria-expanded={open} aria-controls="date-planner-fields" onClick={() => setOpen((value) => !value)} className="min-h-12 w-full justify-start gap-3 whitespace-normal text-left">
        <Sparkles className="shrink-0 text-primary" /><span><span className="block font-semibold">Nápady na rande s AI</span><span className="block text-xs font-normal text-muted-foreground">Tři návrhy podle vás · OpenAI</span></span>
      </Button>
      <div id="date-planner-fields" hidden={!open} className="mt-3 space-y-3">
        <p className="text-xs leading-relaxed text-muted-foreground">Po klepnutí na Navrhnout rande odešleme OpenAI jen údaje níže, ne vaše vzkazy, fotky ani profily. Generování čerpá AI kredity. Nic se neuloží bez tvého potvrzení.</p>
        <fieldset disabled={generation.isPending} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-medium">Rozpočet pro dva (Kč)<input type="number" min="0" max="100000" step="1" value={budget} onChange={(e) => setBudget(e.target.value)} className={field} /></label>
            <label className="text-xs font-medium">Čas (minuty)<input type="number" min="30" max="720" step="1" value={minutes} onChange={(e) => setMinutes(e.target.value)} className={field} /></label>
          </div>
          <label className="block text-xs font-medium">Co vás baví?<textarea value={interests} onChange={(e) => setInterests(e.target.value)} maxLength={400} placeholder="Třeba procházky, vaření a deskovky" className={`${field} min-h-20 py-3`} /></label>
          <label className="block text-xs font-medium">Město nebo oblast (nepovinné)<input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={100} placeholder="Stačí oblast, ne přesná adresa" className={field} /></label>
          <label className="block text-xs font-medium">Kde chcete být?<select value={setting} onChange={(e) => { const value = e.target.value; if (value === "any" || value === "home" || value === "outside") setSetting(value); }} className={field}><option value="any">Kdekoliv</option><option value="home">Doma</option><option value="outside">Mimo domov</option></select></label>
        </fieldset>
        <Button type="button" disabled={generation.isPending} onClick={generate} className="min-h-12 w-full rounded-xl">
          {generation.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}{generation.isPending ? "Vymýšlím vaše rande…" : ideas.length ? "Navrhnout další rande" : "Navrhnout rande"}
        </Button>
        {generation.isPending && <p role="status" className="text-xs text-muted-foreground">OpenAI připravuje tři nápady. Může to chvíli trvat.</p>}
        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
        {chosen && <p role="status" className="text-xs text-success">Nápad je ve formuláři plánu. Uprav datum a potvrď Přidat plán.</p>}
        {ideas.length > 0 && <div className="space-y-3" aria-label="Návrhy rande">
          <p className="text-xs text-muted-foreground">Orientační nápady, ne rezervace. Ceny a dostupnost si ověřte.</p>
          {ideas.map((idea, index) => <article key={`${index}-${idea.title}`} className="space-y-2 rounded-xl border border-border bg-background/35 p-3">
            <h3 className="break-words text-sm font-semibold">{idea.title}</h3>
            <p className="text-xs text-primary">Odhad pro dva: {idea.estimatedCost} Kč · {idea.minutes} minut</p>
            <p className="break-words text-sm text-muted-foreground">{idea.description}</p>
            <ol className="list-decimal space-y-1 pl-5 text-xs text-muted-foreground">{idea.steps.map((step, stepIndex) => <li key={stepIndex} className="break-words">{step}</li>)}</ol>
            <Button type="button" variant="secondary" className="h-auto min-h-11 w-full whitespace-normal break-words rounded-xl py-3" disabled={generation.isPending} onClick={() => { if (onChoose(idea)) setChosen(idea.title); }}>Použít nápad: {idea.title}</Button>
          </article>)}
        </div>}
      </div>
    </div>
  );
}