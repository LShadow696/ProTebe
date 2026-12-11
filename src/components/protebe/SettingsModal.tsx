import { useState } from "react";
import { motion } from "motion/react";
import { Loader2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { CoupleSettings, PartnerId, PartnerInfo } from "@/lib/couple";
import { Avatar } from "./Avatar";
import * as Dialog from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/button";
import { FeedbackSettings } from "./FeedbackSettings";
import { HomeLayoutSettings } from "./HomeLayoutSettings";
import { audio } from "@/lib/sound";
import { AppearanceSettings } from "./AppearanceSettings";
import { HealthCheck, NotificationPrefs } from "./NotificationPrefs";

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
    if (saving) return;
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
      audio.haptic("error");
      setError("Uložení se nepovedlo, zkuste to prosím znovu.");
      return;
    }
    audio.haptic("success");
    onSaved();
    onClose();
  };

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
    <Dialog.Portal>
    <Dialog.Content asChild aria-describedby={undefined} onCloseAutoFocus={(event) => {
      event.preventDefault();
      requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('button[aria-label="Nastavení"]')?.focus({ preventScroll: true }));
    }}>
    <motion.div
      initial={{ opacity: 0, y: 48, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 36, scale: 0.98 }}
      transition={{ type: "spring", stiffness: 380, damping: 36, mass: 0.8 }}
      className="fixed inset-0 z-50 overflow-y-auto bg-background/95 backdrop-blur-xl"
    >
      <div className="mx-auto max-w-md px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))]">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-background/90 pb-4 backdrop-blur-xl">
          <div>
            <p className="editorial-label">Pro Tebe</p>
            <Dialog.Title className="font-serif text-3xl">Nastavení</Dialog.Title>
          </div>
          <Button variant="ghost" size="icon" type="button" disabled={saving} onClick={onClose} aria-label="Zavřít" className="rounded-xl">
            <X className="h-5 w-5" />
          </Button>
        </div>

        <AppearanceSettings />

        <div className="mt-6 border-b border-border pb-5">
          <label htmlFor="relationship-start" className="text-xs uppercase tracking-wider text-muted-foreground">
            Začátek vztahu
          </label>
          <input
            id="relationship-start"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="mt-2 h-12 w-full rounded-xl border border-input bg-secondary/40 px-4 text-base outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <PartnerFields id="frantisek" value={a} onChange={setA} title="On" />
        <PartnerFields id="michaela" value={b} onChange={setB} title="Ona" />
        <FeedbackSettings />
        <HomeLayoutSettings />
        <NotificationPrefs />
        <HealthCheck />

        {error && <p className="mt-3 text-center text-xs text-destructive">{error}</p>}

        <Button
          type="button"
          onClick={save}
          disabled={saving || !startDate || !a.name.trim() || !b.name.trim()}
          className="sticky bottom-[max(1rem,env(safe-area-inset-bottom))] mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-lg active:scale-95 disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Uložit
        </Button>
      </div>
    </motion.div>
    </Dialog.Content>
    </Dialog.Portal>
    </Dialog.Root>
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
      <label htmlFor={`${id}-${key}`} className="text-xs text-muted-foreground">
        {label}
      </label>
      <input
        id={`${id}-${key}`}
        type={type}
        value={value[key]}
        placeholder={placeholder}
        onChange={(e) => onChange({ ...value, [key]: e.target.value })}
        className="mt-1 h-12 w-full rounded-xl border border-input bg-secondary/60 px-3 text-base outline-none focus:ring-2 focus:ring-ring"
      />
    </div>
  );

  return (
    <div className="mt-6 space-y-3 border-b border-border pb-5">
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
