import { useEffect, useState } from "react";
import { Activity } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useIdentity } from "@/lib/couple";
import { useNotificationPrefs, useSetNotificationPref } from "@/lib/together";
import { NOTIFY_CATEGORIES, shouldNotify } from "@/lib/together-rules";

export function NotificationPrefs() {
  const { identity } = useIdentity();
  const prefs = useNotificationPrefs();
  const setPref = useSetNotificationPref();
  if (!identity) return null;
  const mine = (prefs.data ?? []).filter((p) => p.partner === identity);
  return (
    <section className="mt-5 border-b border-border pb-4" aria-labelledby="notify-prefs-title">
      <h3 id="notify-prefs-title" className="font-serif text-xl">Co mi má chodit</h3>
      <p className="mb-2 text-xs text-muted-foreground">Platí jen pro tvoje upozornění, partnera to neovlivní.</p>
      {NOTIFY_CATEGORIES.map((c) => (
        <div key={c.id} className="flex min-h-12 items-center justify-between gap-3">
          <label htmlFor={`notify-${c.id}`} className="text-sm">{c.label}</label>
          <Switch id={`notify-${c.id}`} checked={shouldNotify(mine, c.id)} disabled={prefs.isLoading}
            onCheckedChange={(enabled) => setPref.mutate({ partner: identity, category: c.id, enabled })} />
        </div>
      ))}
      {setPref.isError && <p role="alert" className="text-xs text-destructive">Nastavení se nepodařilo uložit.</p>}
    </section>
  );
}

export function HealthCheck() {
  const [state, setState] = useState<{ online: boolean; permission: string; subscribed: boolean | null; last: { at: string; sent: number } | null }>({ online: true, permission: "", subscribed: null, last: null });
  useEffect(() => {
    let active = true;
    const permission = typeof Notification === "undefined" ? "unsupported" : Notification.permission;
    let last = null;
    try { last = JSON.parse(localStorage.getItem("protebe-last-push") ?? "null"); } catch { /* ignore */ }
    setState((s) => ({ ...s, online: navigator.onLine, permission, last }));
    void (async () => {
      try {
        const reg = await navigator.serviceWorker?.getRegistration("/");
        const sub = await reg?.pushManager.getSubscription();
        if (active) setState((s) => ({ ...s, subscribed: !!sub }));
      } catch { if (active) setState((s) => ({ ...s, subscribed: false })); }
    })();
    return () => { active = false; };
  }, []);
  const row = (label: string, ok: boolean | null, text: string) => (
    <div className="flex min-h-10 items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <span className={ok === null ? "text-muted-foreground" : ok ? "text-success" : "text-destructive"}>{text}</span>
    </div>
  );
  return (
    <section className="mt-5 border-b border-border pb-4" aria-labelledby="health-title">
      <h3 id="health-title" className="mb-2 flex items-center gap-2 font-serif text-xl"><Activity className="h-4 w-4" /> Kontrola stavu</h3>
      {row("Připojení", state.online, state.online ? "Online" : "Bez připojení")}
      {row("Povolení upozornění", state.permission === "granted", state.permission === "granted" ? "Povoleno" : state.permission === "denied" ? "Zakázáno" : state.permission === "unsupported" ? "Nepodporováno" : "Nepovoleno")}
      {row("Tento telefon přijímá", state.subscribed, state.subscribed === null ? "Zjišťuji…" : state.subscribed ? "Ano" : "Ne – zapni v My dva")}
      {row("Naposledy odesláno", state.last ? state.last.sent > 0 : null, state.last ? `${new Date(state.last.at).toLocaleString("cs-CZ", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })} · ${state.last.sent > 0 ? "doručeno" : "partner nemá zapnuto"}` : "Zatím nic")}
    </section>
  );
}
