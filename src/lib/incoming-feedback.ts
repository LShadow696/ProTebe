export interface IncomingItem { id: string; author: string }

/** Seed from the initial history, then announce every new partner action once. */
export function newIncomingItems<T extends IncomingItem>(items: T[], seen: Set<string> | null, me: string) {
  const next = new Set(seen ?? []);
  const incoming: T[] = [];
  for (const item of items) {
    if (item.id.startsWith("temp-")) continue;
    if (seen !== null && !next.has(item.id) && item.author !== me) incoming.push(item);
    next.add(item.id);
  }
  return { seen: next, incoming };
}