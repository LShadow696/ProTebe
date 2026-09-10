import { CalendarHeart, Heart, Images, MessageCircle, Users } from "lucide-react";
import { audio } from "@/lib/sound";

export type TabId = "home" | "moments" | "chat" | "plan" | "us";

const TABS: { id: TabId; label: string; icon: typeof Heart }[] = [
  { id: "home", label: "Domů", icon: Heart },
  { id: "moments", label: "Momenty", icon: Images },
  { id: "chat", label: "Vzkazy", icon: MessageCircle },
  { id: "plan", label: "Plán", icon: CalendarHeart },
  { id: "us", label: "My dva", icon: Users },
];

export function BottomNav({
  active,
  onChange,
  unread,
}: {
  active: TabId;
  onChange: (id: TabId) => void;
  unread?: number;
}) {
  return (
    <nav className="safe-bottom fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background/90 backdrop-blur-2xl">
      <div className="mx-auto flex h-20 max-w-md items-center px-5">
        {TABS.map((tab) => {
          const isActive = active === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                audio.haptic(15);
                onChange(tab.id);
              }}
              className={`relative flex h-16 flex-1 flex-col items-center justify-center gap-1.5 text-[9px] font-semibold uppercase transition-colors ${
                isActive ? "text-gold" : "text-muted-foreground/55"
              }`}
            >
              <tab.icon className={`h-5 w-5 ${isActive && tab.id === "home" ? "fill-gold/20" : ""}`} />
              {tab.label}
              {tab.id === "chat" && unread ? (
                <span className="absolute right-1/4 top-2 h-2 w-2 rounded-full bg-primary" />
              ) : null}
              {isActive && (
                <span className="absolute top-1 h-1.5 w-1.5 rounded-full bg-gold shadow-[0_0_8px_var(--gold)]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
