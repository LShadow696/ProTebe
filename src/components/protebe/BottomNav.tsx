import { Gift, Heart, Images, MessageCircle, Users } from "lucide-react";
import { audio } from "@/lib/sound";

export type TabId = "home" | "moments" | "chat" | "wishes" | "us";

const TABS: { id: TabId; label: string; icon: typeof Heart }[] = [
  { id: "home", label: "Domů", icon: Heart },
  { id: "moments", label: "Momenty", icon: Images },
  { id: "chat", label: "Vzkazy", icon: MessageCircle },
  { id: "wishes", label: "Přání", icon: Gift },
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
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/88 backdrop-blur-2xl">
      <div className="mx-auto flex h-[4.5rem] max-w-md items-stretch px-1.5">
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
              className={`relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[10px] font-semibold uppercase transition-colors ${
                isActive ? "text-primary" : "text-muted-foreground/65"
              }`}
            >
              <tab.icon className={`h-5 w-5 ${isActive && tab.id === "home" ? "fill-primary/25" : ""}`} />
              {tab.label}
              {tab.id === "chat" && unread ? (
                <span className="absolute right-1/4 top-2 h-2 w-2 rounded-full bg-primary" />
              ) : null}
              {isActive && (
                <span className="absolute top-0 h-0.5 w-8 rounded-full bg-primary shadow-[0_0_12px_var(--primary)]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
