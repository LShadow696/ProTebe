import { Gift, Heart, Images, MessageCircle, Users } from "lucide-react";
import { audio } from "@/lib/sound";
import { Button } from "@/components/ui/button";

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
    <nav aria-label="Hlavní nabídka" className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-2xl">
      <div className="mx-auto flex h-[4.5rem] max-w-md items-stretch px-1.5">
        {TABS.map((tab) => {
          const isActive = active === tab.id;
          return (
            <Button
              key={tab.id}
              variant="ghost"
              type="button"
              aria-current={isActive ? "page" : undefined}
              aria-label={tab.id === "chat" && unread ? `${tab.label}, ${unread} nepřečtených` : tab.label}
              onClick={() => {
                if (isActive) return;
                audio.haptic("selection");
                onChange(tab.id);
              }}
              className={`relative h-full min-h-14 min-w-0 flex-1 flex-col gap-1 rounded-none px-0 text-[10px] font-semibold hover:bg-secondary/40 [&_svg]:size-5 ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <tab.icon className={`h-5 w-5 ${isActive && tab.id === "home" ? "fill-primary/25" : ""}`} />
              {tab.label}
              {tab.id === "chat" && unread ? (
                <span aria-hidden="true" className="absolute right-2 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] text-primary-foreground">{unread > 9 ? "9+" : unread}</span>
              ) : null}
              {isActive && (
                <span className="absolute top-0 h-0.5 w-8 rounded-full bg-primary shadow-[0_0_12px_var(--primary)]" />
              )}
            </Button>
          );
        })}
      </div>
    </nav>
  );
}
