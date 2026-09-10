import { useEffect, useState } from "react";
import { Bell, BellRing, Facebook, Instagram, LogOut, Settings, UserCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  askNotificationPermission,
  isOnline,
  OTHER,
  type PartnerId,
  type PartnerInfo,
  type Presence,
} from "@/lib/couple";
import { Avatar } from "./Avatar";
import { AvatarPicker } from "./AvatarPicker";

export function Profile({
  me,
  partners,
  presence,
  momentsCount,
  notesCount,
  onSwitch,
  onOpenSettings,
  onChanged,
}: {
  me: PartnerId;
  partners: Record<PartnerId, PartnerInfo>;
  presence: Presence[];
  momentsCount: number;
  notesCount: number;
  onSwitch: (id: PartnerId) => void;
  onOpenSettings: () => void;
  onChanged: () => void;
}) {

  const [permission, setPermission] = useState<string>("default");

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
    } else {
      setPermission("unsupported");
    }
  }, []);

  const ids: PartnerId[] = ["frantisek", "michaela"];

  return (
    <section className="space-y-4">
      <div className="card-soft rounded-2xl p-6 text-center">
        <div className="flex items-center justify-center gap-4">
          <Avatar
            partner="frantisek"
            info={partners.frantisek}
            size="lg"
            online={isOnline(presence.find((p) => p.partner === "frantisek"))}
          />
          <span className="font-serif text-2xl text-primary">&hearts;</span>
          <Avatar
            partner="michaela"
            info={partners.michaela}
            size="lg"
            online={isOnline(presence.find((p) => p.partner === "michaela"))}
          />
        </div>
        <p className="editorial-label mt-5">My dva</p>
        <h2 className="mt-1 font-serif text-3xl italic">
          {partners.frantisek.name} &amp; {partners.michaela.name}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {partners[me].nickname} právě používá tento telefon
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="border-r border-border py-3">
            <p className="font-serif text-xl">{momentsCount}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
              momentů
            </p>
          </div>
          <div className="py-3">
            <p className="font-serif text-xl">{notesCount}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
              vzkazů
            </p>
          </div>
        </div>
      </div>

      {ids.map((id) => (
        <div key={id} className="card-soft rounded-2xl p-4">
          <div className="flex items-center gap-3">
            <Avatar partner={id} info={partners[id]} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{partners[id].fullName}</p>
              <p className="text-xs text-muted-foreground">{partners[id].nickname}</p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            {partners[id].facebookUrl && (
              <a
                href={partners[id].facebookUrl}
                target="_blank"
                rel="noreferrer"
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border py-2.5 text-xs"
              >
                <Facebook className="h-3.5 w-3.5 text-him" /> Facebook
              </a>
            )}
            {partners[id].instagramUrl && (
              <a
                href={partners[id].instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border py-2.5 text-xs"
              >
                <Instagram className="h-3.5 w-3.5 text-her" /> Instagram
              </a>
            )}
          </div>
          <AvatarPicker partner={id} info={partners[id]} onChanged={onChanged} />
        </div>

      ))}

      <div className="card-soft space-y-3 rounded-2xl p-4">
        <button
          type="button"
          onClick={() => onSwitch(OTHER[me])}
          className="flex w-full items-center justify-between rounded-xl bg-secondary/40 px-4 py-3 text-sm active:scale-95"
        >
          <span className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-gold" />
            Přepnout na {partners[OTHER[me]].name}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="flex w-full items-center gap-2 rounded-xl bg-secondary/40 px-4 py-3 text-sm active:scale-95"
        >
          <Settings className="h-4 w-4 text-gold" /> Jména, fotky, datum
        </button>

        <button
          type="button"
          disabled={permission === "granted" || permission === "unsupported"}
          onClick={async () => setPermission(await askNotificationPermission())}
          className="flex w-full items-center gap-2 rounded-xl bg-secondary/40 px-4 py-3 text-sm active:scale-95 disabled:opacity-60"
        >
          {permission === "granted" ? (
            <BellRing className="h-4 w-4 text-emerald-400" />
          ) : (
            <Bell className="h-4 w-4 text-gold" />
          )}
          {permission === "granted"
            ? "Upozornění jsou zapnutá"
            : permission === "denied"
              ? "Upozornění zakázána v prohlížeči"
              : permission === "unsupported"
                ? "Upozornění tento prohlížeč nepodporuje"
                : "Zapnout upozornění"}
        </button>

        <button
          type="button"
          onClick={() => supabase.auth.signOut()}
          className="flex w-full items-center gap-2 rounded-xl border border-destructive/40 px-4 py-3 text-sm text-destructive active:scale-95"
        >
          <LogOut className="h-4 w-4" /> Zamknout aplikaci
        </button>
      </div>

      <p className="pb-4 text-center text-[11px] text-muted-foreground">
        Pro Tebe · jen pro nás dva
      </p>
    </section>
  );
}
