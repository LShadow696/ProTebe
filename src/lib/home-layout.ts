import { useEffect, useState } from "react";

export const HOME_SECTIONS = [
  { id: "live", title: "Právě probíhá" },
  { id: "thinking", title: "Myslím na tebe" },
  { id: "memories", title: "Vzpomínky" },
  { id: "mood", title: "Nálada dne" },
  { id: "question", title: "Otázka dne" },
  { id: "kiss", title: "Pusinky naživo" },
] as const;
export type HomeSectionId = (typeof HOME_SECTIONS)[number]["id"];
export interface HomeLayout { order: HomeSectionId[]; hidden: HomeSectionId[] }

const KEY = "protebe-home-layout";
const EVENT = "protebe-home-layout-changed";
const ALL = HOME_SECTIONS.map((s) => s.id) as HomeSectionId[];
export const DEFAULT_HOME_LAYOUT: HomeLayout = { order: [...ALL], hidden: [] };

/** Keeps known ids once, appends sections added later so nothing ever disappears. */
export function normalizeLayout(raw: unknown): HomeLayout {
  const value = (raw && typeof raw === "object" ? raw : {}) as { order?: unknown; hidden?: unknown };
  const known = (list: unknown) => (Array.isArray(list) ? list : []).filter((id): id is HomeSectionId => ALL.includes(id as HomeSectionId));
  const order = [...new Set(known(value.order))];
  for (const id of ALL) if (!order.includes(id)) order.push(id);
  return { order, hidden: [...new Set(known(value.hidden))] };
}

export function moveSection(layout: HomeLayout, id: HomeSectionId, delta: -1 | 1): HomeLayout {
  const order = [...layout.order];
  const from = order.indexOf(id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= order.length) return layout;
  [order[from], order[to]] = [order[to]!, order[from]!];
  return { ...layout, order };
}

export function toggleSection(layout: HomeLayout, id: HomeSectionId, visible: boolean): HomeLayout {
  const hidden = layout.hidden.filter((h) => h !== id);
  return { ...layout, hidden: visible ? hidden : [...hidden, id] };
}

export function visibleSections(layout: HomeLayout): HomeSectionId[] {
  return layout.order.filter((id) => !layout.hidden.includes(id));
}

function read(): HomeLayout {
  try { return normalizeLayout(JSON.parse(localStorage.getItem(KEY) ?? "null")); } catch { return DEFAULT_HOME_LAYOUT; }
}

export function useHomeLayout() {
  const [layout, setLayout] = useState<HomeLayout>(DEFAULT_HOME_LAYOUT);
  useEffect(() => {
    const sync = () => setLayout(read());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener("storage", sync); };
  }, []);
  const save = (next: HomeLayout) => {
    localStorage.setItem(KEY, JSON.stringify(next));
    setLayout(next);
    window.dispatchEvent(new Event(EVENT));
  };
  return [layout, save] as const;
}
