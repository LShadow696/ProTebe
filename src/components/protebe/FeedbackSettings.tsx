import { useEffect, useState } from "react";
import { Vibrate, Volume2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { audio, getFeedbackPreferences, saveFeedbackPreferences, type FeedbackPreferences } from "@/lib/sound";

export function FeedbackSettings() {
  const [preferences, setPreferences] = useState<FeedbackPreferences>({ haptics: true, sounds: true });
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    setPreferences(getFeedbackPreferences());
    setSupported(typeof navigator.vibrate === "function");
  }, []);
  const change = (key: keyof FeedbackPreferences, enabled: boolean) => {
    const next = { ...preferences, [key]: enabled };
    saveFeedbackPreferences(next);
    setPreferences(next);
    if (enabled && key === "haptics") audio.haptic("selection");
    if (enabled && key === "sounds") audio.playChime();
  };
  return (
    <section className="mt-5 border-y border-border py-4" aria-labelledby="feedback-title">
      <h3 id="feedback-title" className="mb-2 font-serif text-xl">Odezva telefonu</h3>
      {([
        { key: "haptics", title: "Jemné vibrace", Icon: Vibrate },
        { key: "sounds", title: "Zvuky aplikace", Icon: Volume2 },
      ] as const).map(({ key, title, Icon }) => (
        <div key={key} className="flex min-h-14 items-center justify-between gap-3">
          <label htmlFor={`feedback-${key}`} className="flex items-center gap-3 text-sm"><Icon className="h-4 w-4 text-muted-foreground" />{title}</label>
          <div className="flex min-h-11 items-center">
            <Switch id={`feedback-${key}`} checked={preferences[key]} disabled={key === "haptics" && !supported} onCheckedChange={(enabled) => change(key, enabled)} />
          </div>
        </div>
      ))}
      {!supported && <p className="mt-1 text-xs text-muted-foreground">Tento prohlížeč vibrace nepodporuje. Na iPhonu zůstává vizuální a zvuková odezva.</p>}
    </section>
  );
}