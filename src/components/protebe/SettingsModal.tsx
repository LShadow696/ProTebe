import { useRef, useState } from "react";
import { motion } from "motion/react";
import { Loader2, Upload, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { compressImage } from "@/lib/image";
import type { CoupleSettings, PartnerId, PartnerInfo } from "@/lib/couple";
import { Avatar } from "./Avatar";
import { PushToggle } from "./PushToggle";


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
      <div className="mx-auto max-w-md px-4 pb-24 pt-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="editorial-label">Pro Tebe</p>
            <h2 className="font-serif text-3xl italic">Nastavení</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Zavřít" className="p-2">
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
            className="mt-2 w-full rounded-xl border border-input bg-secondary/40 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <PushToggle />


        <PartnerFields
          id="frantisek"
          value={a}
          onChange={setA}
          title="On"
        />
        <PartnerFields id="michaela" value={b} onChange={setB} title="Ona" />

        {error && <p className="mt-3 text-center text-xs text-destructive">{error}</p>}

        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground active:scale-95 disabled:opacity-60"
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
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const pickAvatar = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const { blob } = await compressImage(file, 400, 0.8);
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      onChange({ ...value, avatarUrl: dataUrl });
    } finally {
      setBusy(false);
    }
  };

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
        className="mt-1 w-full rounded-xl border border-input bg-secondary/60 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
    </div>
  );

  return (
    <div className="card-soft mt-4 space-y-3 rounded-2xl p-4">
      <div className="flex items-center gap-3">
        <Avatar partner={id} info={value} size="lg" />
        <div>
          <p className="font-serif text-lg">{title}</p>
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="mt-1 flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs active:scale-95"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            Změnit fotku
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => pickAvatar(e.target.files?.[0])}
          />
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
