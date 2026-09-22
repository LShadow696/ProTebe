import { useState } from "react";
import { motion } from "motion/react";
import { Loader2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { CoupleSettings, PartnerId, PartnerInfo } from "@/lib/couple";
import { Avatar } from "./Avatar";

export function SettingsModal({
  settings,
  partners,
  onClose,
  onSaved,
}: {
  settings: CoupleSettings;
  partners: Record<PartnerId, PartnerInfo>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [startDate, setStartDate] = useState(settings.start_date);
  const [a, setA] = useState<PartnerInfo>(partners.frantisek);
  const [b, setB] = useState<PartnerInfo>(partners.michaela);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setSaving(true);
    setError(null);
    const { error: err } = await supabase
      .from("couple_settings")
      .upsert(
        {
          id: "main",
          start_date: startDate,
          partner_a: a as unknown as Record<string, string>,
          partner_b: b as unknown as Record<string, string>,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      );
    setSaving(false);
    if (err) {
      setError("Uložení se nepovedlo, zkuste to prosím znovu.");
      return;
    }
    onSaved();
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 overflow-y-auto bg-background/95 backdrop-blur-xl"
    >
      <div className="mx-auto max-w-md px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between">
          <div>
            <p className="editorial-label">Pro Tebe</p>
            <h2 className="font-serif text-3xl italic">Nastavení</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Zavřít" className="flex h-11 w-11 items-center justify-center rounded-xl">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="card-soft mt-4 rounded-2xl p-4">
          <label className="text-xs uppercase tracking-wider text-muted-foreground">
            Začátek vztahu
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="mt-2 h-12 w-full rounded-xl border border-input bg-secondary/40 px-4 text-base outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <PartnerFields id="frantisek" value={a} onChange={setA} title="On" />
        <PartnerFields id="michaela" value={b} onChange={setB} title="Ona" />

        {error && <p className="mt-3 text-center text-xs text-destructive">{error}</p>}

        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="sticky bottom-[max(1rem,env(safe-area-inset-bottom))] mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-lg active:scale-95 disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Uložit
        </button>
      </div>
    </motion.div>
  );
}

function PartnerFields({
  id,
  value,
  onChange,
  title,
}: {
  id: PartnerId;
  value: PartnerInfo;
  onChange: (info: PartnerInfo) => void;
  title: string;
}) {
  const field = (
    label: string,
    key: keyof PartnerInfo,
    placeholder = "",
    type = "text",
  ) => (
    <div>
      <label className="text-[11px] uppercase tracking-wider text-muted-foreground">
        {label}
      </label>
      <input
        type={type}
        value={value[key]}
        placeholder={placeholder}
        onChange={(e) => onChange({ ...value, [key]: e.target.value })}
        className="mt-1 h-12 w-full rounded-xl border border-input bg-secondary/60 px-3 text-base outline-none focus:ring-2 focus:ring-ring"
      />
    </div>
  );

  return (
    <div className="card-soft mt-4 space-y-3 rounded-2xl p-4">
      <div className="flex items-center gap-3">
        <Avatar partner={id} info={value} size="lg" />
        <div>
          <p className="font-serif text-lg">{title}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Fotku změníš v záložce „My dva“ — uloží se hned.
          </p>
        </div>
      </div>
      {field("Jméno", "name")}
      {field("Celé jméno", "fullName")}
      {field("Přezdívka", "nickname")}
      {field("Facebook", "facebookUrl", "https://facebook.com/…", "url")}
      {field("Instagram", "instagramUrl", "https://instagram.com/…", "url")}
    </div>
  );
}
