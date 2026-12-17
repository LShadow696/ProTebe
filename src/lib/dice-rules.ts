export type DiceListKey = "actions" | "places" | "positions" | "moods";
export type DiceLists = Record<DiceListKey, string[]>;
export const DEFAULT_DICE_LISTS: DiceLists = {
  actions: ["Polib", "Olízni", "Pomasíruj", "Pohlaď", "Kousni jemně", "Fouknu na", "Lechtej", "Políbej pomalu"],
  places: ["krk", "ústa", "ucho", "záda", "zadeček", "stehna", "bříško", "prsa", "ruce", "kde chceš ty"],
  positions: ["Zezadu", "Ona nahoře", "On nahoře", "Na lžičky", "Vsedě v objetí", "Ve stoje", "Na boku", "Překvapení – vyber ty"],
  moods: ["pomalu", "s očima zavřenýma", "na 1 minutu", "bez rukou", "šeptem", "ve tmě", "s pusinkou navíc"],
};

export function verifiedDiceValues(mode: "touch" | "position" | "custom", values: string[], rows: Array<{ key: string; items: string[]; position: number; hidden: boolean }>): boolean {
  const list = (key: DiceListKey) => {
    const items = rows.find((row) => row.key === key)?.items.filter((value) => value.trim().length > 0);
    return items?.length ? items : DEFAULT_DICE_LISTS[key];
  };
  const allowed = mode === "custom" ? rows.filter((row) => row.key.startsWith("custom_") && !row.hidden && row.items.some((value) => value.trim())).sort((a, b) => a.position - b.position).map((row) => row.items)
    : (mode === "touch" ? [list("actions"), list("places"), list("moods")] : [list("positions"), list("moods")]);
  return allowed.length === values.length && values.every((value, index) => allowed[index]?.includes(value));
}