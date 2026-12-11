import { ChevronDown, ChevronUp } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { HOME_SECTIONS, moveSection, toggleSection, useHomeLayout } from "@/lib/home-layout";
import { audio } from "@/lib/sound";

export function HomeLayoutSettings() {
  const [layout, save] = useHomeLayout();
  const title = (id: string) => HOME_SECTIONS.find((s) => s.id === id)?.title ?? id;
  return (
    <section className="mt-5 border-y border-border py-4" aria-labelledby="home-layout-title">
      <h3 id="home-layout-title" className="font-serif text-xl">Moje obrazovka Domů</h3>
      <p className="mb-2 text-xs text-muted-foreground">Pořadí a skrytí platí jen pro tento telefon. Nic se nemaže.</p>
      <ul className="space-y-1">
        {layout.order.map((id, index) => (
          <li key={id} className="grid min-h-12 grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <label htmlFor={`home-${id}`} className="truncate text-sm">{title(id)}</label>
            <div className="flex shrink-0 items-center gap-1">
              <button type="button" aria-label={`Posunout ${title(id)} nahoru`} disabled={index === 0} onClick={() => { audio.haptic("selection"); save(moveSection(layout, id, -1)); }} className="grid h-10 w-10 place-items-center rounded-xl disabled:opacity-30"><ChevronUp className="h-4 w-4" /></button>
              <button type="button" aria-label={`Posunout ${title(id)} dolů`} disabled={index === layout.order.length - 1} onClick={() => { audio.haptic("selection"); save(moveSection(layout, id, 1)); }} className="grid h-10 w-10 place-items-center rounded-xl disabled:opacity-30"><ChevronDown className="h-4 w-4" /></button>
              <Switch id={`home-${id}`} checked={!layout.hidden.includes(id)} onCheckedChange={(v) => save(toggleSection(layout, id, v))} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
