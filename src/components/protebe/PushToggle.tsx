import { Bell, BellOff, ExternalLink, Loader2 } from "lucide-react";
import { usePushNotifications } from "@/lib/push";
import { useIdentity } from "@/lib/couple";
import { Button } from "@/components/ui/button";

export function PushToggle() {
  const { identity } = useIdentity();
  const { state, error, enable, disable } = usePushNotifications(identity);

  return (
    <div className="card-soft mt-4 rounded-2xl p-4">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">
        Upozornění na telefon
      </p>

      {state === "unsupported" && (
        <p className="mt-2 text-xs text-muted-foreground">
          Tento prohlížeč upozornění nepodporuje. Na iPhonu nejdřív přidej appku na plochu
          (Sdílet → Přidat na plochu) a otevři ji odtud.
        </p>
      )}

      {state === "open-in-new-tab" && (
        <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
          <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Otevři appku v samostatném okně (nebo z plochy telefonu) a pak upozornění zapni.
        </p>
      )}

      {state === "denied" && (
        <p className="mt-2 text-xs text-muted-foreground">
          Upozornění jsou v prohlížeči zakázaná. Povol je v nastavení stránky a zkus to znovu.
        </p>
      )}

      {(state === "off" || state === "on" || state === "working") && (
        <>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {state === "on"
              ? "Zapnuto — pusinky, vzkazy i nové fotky přijdou i při zavřené appce."
              : "Zapni si upozornění na pusinky, vzkazy a nové fotky."}
          </p>
          <Button
            type="button"
            disabled={state === "working" || !identity}
            onClick={() => (state === "on" ? disable() : enable())}
            className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold active:scale-95 disabled:opacity-60 ${
              state === "on"
                ? "border border-border bg-secondary/60 text-foreground"
                : "bg-primary text-primary-foreground"
            }`}
          >
            {state === "working" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : state === "on" ? (
              <BellOff className="h-4 w-4" />
            ) : (
              <Bell className="h-4 w-4" />
            )}
            {state === "on" ? "Vypnout upozornění" : "Zapnout upozornění"}
          </Button>
        </>
      )}
      {error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
    </div>
  );
}
