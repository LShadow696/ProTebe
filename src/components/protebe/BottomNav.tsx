import { Gift, Heart, Images, MessageCircle, Users } from "lucide-react";
import { motion } from "motion/react";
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
    <nav aria-label="Hlavní nabídka" className="safe-bottom glass-nav fixed inset-x-0 bottom-0 z-40 border-t border-border backdrop-blur-2xl">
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
              className={`relative h-full min-h-14 min-w-0 flex-1 flex-col gap-1 rounded-none px-0 text-[11px] font-medium hover:bg-transparent [&_svg]:size-5 ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <span className="relative flex h-7 w-12 items-center justify-center">
                {isActive && (
                  <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-primary/12" transition={{ type: "spring", stiffness: 520, damping: 38, mass: 0.8 }} />
                )}
                <motion.span
                  className="relative"
                  animate={isActive ? { scale: [1, 1.18, 1], y: [0, -2, 0] } : { scale: 1, y: 0 }}
                  transition={{ duration: 0.42, ease: [0.34, 1.36, 0.64, 1] }}
                >
                  <tab.icon className={`h-5 w-5 transition-[fill] duration-300 ${isActive ? "fill-primary/25" : ""}`} />
                </motion.span>
              </span>
              {tab.label}
              {tab.id === "chat" && unread ? (
                <span aria-hidden="true" className="absolute right-2 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] text-primary-foreground">{unread > 9 ? "9+" : unread}</span>
              ) : null}
            </Button>
          );
        })}
      </div>
    </nav>
  );
}
