import { useEffect, useState } from "react";
import { audio } from "@/lib/sound";

export interface JumpSection { id: string; label: string }

/** Sticky chips that jump between the sections of a long tab and show where you are. */
export function SectionJump({ sections, label }: { sections: JumpSection[]; label: string }) {
  const [active, setActive] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    const update = () => {
      // The current section is the last one whose heading has passed the upper third of the screen.
      const line = window.innerHeight * 0.35;
      let current = sections[0]?.id ?? "";
      for (const section of sections) {
        const element = document.getElementById(section.id);
        if (element && element.getBoundingClientRect().top <= line) current = section.id;
      }
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [sections]);

  const jump = (id: string) => {
    const element = document.getElementById(id);
    if (!element) return;
    audio.haptic("selection");
    element.style.scrollMarginTop = "6.5rem";
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    setActive(id);
  };

  return (
    <nav aria-label={label} className="glass-nav sticky top-[calc(env(safe-area-inset-top)+0.5rem)] z-30 flex gap-1 rounded-full border border-border p-1 shadow-sm backdrop-blur-2xl">
      {sections.map((section) => {
        const current = active === section.id;
        return (
          <button
            key={section.id}
            type="button"
            aria-current={current ? "true" : undefined}
            onClick={() => jump(section.id)}
            className={`min-h-11 min-w-0 flex-1 truncate rounded-full px-2 text-sm font-medium transition-colors duration-200 outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${current ? "bg-primary/12 text-primary" : "text-muted-foreground"}`}
          >
            {section.label}
          </button>
        );
      })}
    </nav>
  );
}
