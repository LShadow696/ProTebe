import { useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { compressImage } from "@/lib/image";
import type { PartnerId, PartnerInfo } from "@/lib/couple";


async function toDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/** Nahrání profilové fotky, která se hned uloží do společné databáze. */
export function AvatarPicker({
  partner,
  info,
  onChanged,
}: {
  partner: PartnerId;
  info: PartnerInfo;
  onChanged: () => void;
}) {
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const persist = async (avatarUrl: string) => {
    setBusy(true);
    setError(null);
    const next = { ...info, avatarUrl } as unknown as Record<string, string>;
    const patch =
      partner === "frantisek" ? { partner_a: next } : { partner_b: next };
    const { error: err } = await supabase
      .from("couple_settings")
      .upsert(
        { id: "main", ...patch, updated_at: new Date().toISOString() },
        { onConflict: "id" },
      );

    setBusy(false);
    if (err) {
      setError("Fotku se nepodařilo uložit, zkus to prosím znovu.");
      return;
    }
    onChanged();
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const { blob } = await compressImage(file, 512, 0.82);
      const dataUrl = await toDataUrl(blob);
      await persist(dataUrl);
    } catch {
      setBusy(false);
      setError("Fotku se nepodařilo zpracovat.");
    }
  };

  return (
    <div className="mt-3 space-y-2">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => cameraInput.current?.click()}
          disabled={busy}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-border py-2.5 text-xs active:scale-95 disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Camera className="h-3.5 w-3.5 text-gold" />
          )}
          Vyfotit
        </button>
        <button
          type="button"
          onClick={() => galleryInput.current?.click()}
          disabled={busy}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-border py-2.5 text-xs active:scale-95 disabled:opacity-60"
        >
          <ImagePlus className="h-3.5 w-3.5 text-gold" /> Z galerie
        </button>
        {info.avatarUrl && (
          <button
            type="button"
            onClick={() => persist("")}
            disabled={busy}
            aria-label="Odebrat fotku"
            className="flex items-center justify-center rounded-xl border border-destructive/40 px-3 text-destructive active:scale-95 disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      {error && <p className="text-center text-[11px] text-destructive">{error}</p>}
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="user"
        hidden
        onChange={(e) => upload(e.target.files?.[0])}
      />
      <input
        ref={galleryInput}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => upload(e.target.files?.[0])}
      />
    </div>
  );
}
