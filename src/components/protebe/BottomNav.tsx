import { BookHeart, Heart, Images, MessageCircle, Users } from "lucide-react";
import { audio } from "@/lib/sound";

export type TabId = "home" | "moments" | "chat" | "plan" | "us";

const TABS: { id: TabId; label: string; icon: typeof Heart }[] = [
  { id: "home", label: "Domů", icon: Heart },
  { id: "moments", label: "Momenty", icon: Images },
  { id: "chat", label: "Vzkazy", icon: MessageCircle },
  { id: "plan", label: "Deník", icon: BookHeart },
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
    <nav className="safe-bottom fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background/78 backdrop-blur-2xl">
      <div className="mx-auto flex h-[4.75rem] max-w-md items-center px-3">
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
              className={`relative flex h-14 flex-1 flex-col items-center justify-center gap-1 text-[9px] font-semibold uppercase transition-all ${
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
