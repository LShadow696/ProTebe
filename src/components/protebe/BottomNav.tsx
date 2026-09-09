import { Heart, Image, MessageCircleHeart, MessagesSquare, Users } from "lucide-react";
import { audio } from "@/lib/sound";

export type TabId = "home" | "moments" | "chat" | "notes" | "us";

const TABS: { id: TabId; label: string; icon: typeof Heart }[] = [
  { id: "home", label: "Domů", icon: Heart },
  { id: "moments", label: "Momenty", icon: Image },
  { id: "chat", label: "Chat", icon: MessagesSquare },
  { id: "notes", label: "Vzkazy", icon: MessageCircleHeart },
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
    <nav className="safe-bottom fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-md items-stretch">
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
              className={`relative flex flex-1 flex-col items-center gap-1 py-3 text-[11px] transition-colors ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <tab.icon className={`h-5 w-5 ${isActive ? "fill-primary/25" : ""}`} />
              {tab.label}
              {tab.id === "chat" && unread ? (
                <span className="absolute right-1/4 top-2 h-2 w-2 rounded-full bg-primary" />
              ) : null}
              {isActive && (
                <span className="absolute top-0 h-0.5 w-8 rounded-full bg-primary" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
