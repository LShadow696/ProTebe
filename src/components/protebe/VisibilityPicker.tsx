import type { Visibility } from "@/lib/together-rules";
import { toLocalInput } from "@/lib/together";

const OPTIONS: { id: Visibility; label: string }[] = [
  { id: "shared", label: "Hned sdílené" },
  { id: "later", label: "Odhalit později" },
  { id: "private", label: "Jen pro mě" },
];

export function VisibilityPicker({ value, revealAt, onChange, idPrefix }: {
  value: Visibility;
  revealAt: string;
  onChange: (value: Visibility, revealAt: string) => void;
  idPrefix: string;
}) {
  return (
    <div className="space-y-2">
      <div role="radiogroup" aria-label="Kdo to uvidí" className="grid grid-cols-3 gap-1 rounded-xl bg-secondary p-1">
        {OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            onClick={() => onChange(o.id, o.id === "later" && !revealAt ? toLocalInput(new Date(Date.now() + 86400_000).toISOString()) : revealAt)}
            className={`min-h-10 rounded-lg px-1 text-xs font-medium ${value === o.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
      {value === "later" && (
        <label htmlFor={`${idPrefix}-reveal`} className="block text-xs text-muted-foreground">
          Ukázat partnerovi od
          <input
            id={`${idPrefix}-reveal`}
            type="datetime-local"
            value={revealAt}
            onChange={(e) => onChange("later", e.target.value)}
            className="mt-1 h-11 w-full rounded-xl border border-input bg-background/35 px-3 text-base text-foreground"
          />
        </label>
      )}
    </div>
  );
}

export function visibilityBadge(item: { visibility?: string | null; reveal_at?: string | null }) {
  if (item.visibility === "private") return "Jen pro mě";
  if (item.visibility === "later" && item.reveal_at && new Date(item.reveal_at).getTime() > Date.now()) {
    return `Odhalí se ${new Date(item.reveal_at).toLocaleDateString("cs-CZ")}`;
  }
  return null;
}

export function revealIso(value: Visibility, revealAt: string) {
  return value === "later" && revealAt ? new Date(revealAt).toISOString() : null;
}
