import { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  CalendarHeart,
  Heart,
  Image as ImageIcon,
  MapPin,
  MessageCircleHeart,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useSignedUrls,
  type ChatMessage,
  type CoupleEvent,
  type Kiss,
  type Moment,
  type PartnerId,
  type PartnerInfo,
} from "@/lib/couple";

type DiaryFilter = "all" | "moments" | "messages" | "events" | "kisses";

type TimelineItem =
  | { id: string; type: "moment"; date: string; author: PartnerId; moment: Moment }
  | { id: string; type: "message"; date: string; author: PartnerId; message: ChatMessage }
  | { id: string; type: "event"; date: string; author: PartnerId; event: CoupleEvent }
  | { id: string; type: "kiss"; date: string; author: PartnerId; kiss: Kiss }
  | { id: string; type: "anniversary"; date: string; years: number };

const FILTERS: { id: DiaryFilter; label: string }[] = [
  { id: "all", label: "Vše" },
  { id: "moments", label: "Fotky" },
  { id: "messages", label: "Vzkazy" },
  { id: "events", label: "Události" },
  { id: "kisses", label: "Pusinky" },
];

export function Diary({
  startDate,
  partners,
  moments,
  messages,
  events,
  kisses,
  loading,
}: {
  startDate: string;
  partners: Record<PartnerId, PartnerInfo>;
  moments: Moment[];
  messages: ChatMessage[];
  events: CoupleEvent[];
  kisses: Kiss[];
  loading?: boolean;
}) {
  const [filter, setFilter] = useState<DiaryFilter>("all");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  const photoPaths = useMemo(
    () =>
      [...moments.map((moment) => moment.storage_path), ...messages.flatMap((message) => message.image_path ? [message.image_path] : [])]
        .filter((path, index, paths) => paths.indexOf(path) === index),
    [messages, moments],
  );
  const { data: signedUrls } = useSignedUrls(photoPaths);

  const relationship = useMemo(() => getRelationshipSummary(startDate), [startDate]);
  const messageById = useMemo(
    () => new Map(messages.map((message) => [message.id, message])),
    [messages],
  );

  const timeline = useMemo(() => {
    const items: TimelineItem[] = [
      ...moments.map((moment): TimelineItem => ({
        id: `moment-${moment.id}`,
        type: "moment",
        date: moment.created_at,
        author: moment.author,
        moment,
      })),
      ...messages.map((message): TimelineItem => ({
        id: `message-${message.id}`,
        type: "message",
        date: message.created_at,
        author: message.author,
        message,
      })),
      ...events.map((event): TimelineItem => ({
        id: `event-${event.id}`,
        type: "event",
        date: event.starts_at,
        author: event.author,
        event,
      })),
      ...kisses.map((kiss): TimelineItem => ({
        id: `kiss-${kiss.id}`,
        type: "kiss",
        date: kiss.created_at,
        author: kiss.author,
        kiss,
      })),
      ...createAnniversaries(startDate),
    ];

    const needle = search.trim().toLocaleLowerCase("cs-CZ");
    return items
      .filter((item) => filter === "all" || filterMatches(item, filter))
      .filter((item) => !needle || itemSearchText(item, partners, messageById).includes(needle))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [events, filter, kisses, messageById, messages, moments, partners, search, startDate]);

  const grouped = useMemo(() => {
    const groups: { key: string; label: string; items: TimelineItem[] }[] = [];
    timeline.forEach((item) => {
      const date = new Date(item.date);
      const key = `${date.getFullYear()}-${date.getMonth()}`;
      const current = groups[groups.length - 1];
      if (!current || current.key !== key) {
        groups.push({
          key,
          label: date.toLocaleDateString("cs-CZ", { month: "long", year: "numeric" }),
          items: [item],
        });
      } else {
        current.items.push(item);
      }
    });
    return groups;
  }, [timeline]);

  const reactions = messages.filter((message) => message.reaction).length;

  return (
    <div className="space-y-5">
      <section className="cosmic-surface relative overflow-hidden rounded-2xl p-5">
        <div className="absolute right-4 top-4 text-gold/20" aria-hidden>
          <Heart className="h-16 w-16" strokeWidth={0.8} />
        </div>
        <p className="editorial-label">Náš příběh</p>
        <div className="relative mt-3 max-w-[80%]">
          <p className="text-gold-shimmer font-serif text-4xl leading-none">
            {relationship.days.toLocaleString("cs-CZ")} dní spolu
          </p>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Od {relationship.startLabel} · další výročí {relationship.nextLabel}
          </p>
        </div>
        <div className="relative mt-5 flex items-end justify-between border-t border-border pt-4">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Nejbližší výročí</p>
            <p className="mt-1 font-serif text-xl text-gold">{relationship.nextYears}. rok</p>
          </div>
          <p className="font-serif text-3xl">za {relationship.daysToNext} dní</p>
        </div>
      </section>

      <section aria-label="Souhrn našeho příběhu" className="glass grid grid-cols-5 divide-x divide-border rounded-xl py-3 text-center">
        <Stat value={moments.length} label="fotek" />
        <Stat value={messages.length} label="vzkazů" />
        <Stat value={reactions} label="reakcí" />
        <Stat value={events.length} label="událostí" />
        <Stat value={kisses.length} label="pusinek" />
      </section>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Hledat v našem příběhu…"
          className="h-12 w-full rounded-xl border border-input bg-secondary/30 pl-10 pr-10 text-sm outline-none backdrop-blur-xl focus:ring-2 focus:ring-ring"
        />
        {search && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setSearch("")}
            aria-label="Vymazat hledání"
            className="absolute right-1 top-1 h-9 w-9 text-muted-foreground"
          >
            <X />
          </Button>
        )}
      </div>

      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {FILTERS.map((item) => (
          <Button
            key={item.id}
            type="button"
            variant={filter === item.id ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(item.id)}
            className="shrink-0 rounded-full px-4"
          >
            {item.label}
          </Button>
        ))}
      </div>

      {loading && timeline.length === 0 ? (
        <div className="glass h-36 animate-pulse rounded-2xl" />
      ) : grouped.length === 0 ? (
        <div className="glass rounded-2xl px-6 py-12 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-gold" />
          <p className="mt-3 font-serif text-xl">Nic jsme nenašli</p>
          <p className="mt-1 text-xs text-muted-foreground">Zkus jiné slovo nebo zobraz celý příběh.</p>
        </div>
      ) : (
        <div className="space-y-7">
          {grouped.map((group) => (
            <section key={group.key}>
              <div className="mb-3 flex items-center gap-3">
                <h3 className="shrink-0 font-serif text-xl capitalize text-gold">{group.label}</h3>
                <span className="h-px flex-1 bg-border" />
              </div>
              <div className="relative space-y-3 pl-7 before:absolute before:bottom-3 before:left-[9px] before:top-3 before:w-px before:bg-border">
                {group.items.map((item) => (
                  <TimelineCard
                    key={item.id}
                    item={item}
                    partners={partners}
                    parent={item.type === "message" && item.message.reply_to ? messageById.get(item.message.reply_to) : undefined}
                    imageUrl={item.type === "moment"
                      ? signedUrls?.[item.moment.storage_path]
                      : item.type === "message" && item.message.image_path
                        ? signedUrls?.[item.message.image_path]
                        : undefined}
                    expanded={expanded === item.id}
                    onToggle={() => setExpanded((current) => current === item.id ? null : item.id)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="min-w-0 px-1">
      <p className="font-serif text-lg text-foreground">{value}</p>
      <p className="truncate text-[8px] uppercase tracking-wide text-muted-foreground">{label}</p>
    </div>
  );
}

function TimelineCard({
  item,
  partners,
  parent,
  imageUrl,
  expanded,
  onToggle,
}: {
  item: TimelineItem;
  partners: Record<PartnerId, PartnerInfo>;
  parent?: ChatMessage | undefined;
  imageUrl?: string | undefined;
  expanded: boolean;
  onToggle: () => void;
}) {
  const meta = itemMeta(item);
  const Icon = meta.icon;
  const author = "author" in item ? partners[item.author] : undefined;
  const isLongMessage = item.type === "message" && ((item.message.body?.length ?? 0) > 180 || (item.message.body?.split("\n").length ?? 1) > 4);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="glass relative rounded-xl p-4 transition-[border-color,box-shadow] hover:border-primary/25 hover:shadow-[0_18px_46px_-30px_var(--primary)]"
    >
      <span className={`absolute -left-[27px] top-5 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-background ${meta.color}`}>
        <Icon className="h-3 w-3" />
      </span>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-[10px] font-semibold uppercase tracking-wide ${meta.color}`}>{meta.label}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {formatDiaryDate(item.date)}{author ? ` · ${author.name}` : ""}
          </p>
        </div>
        {item.type === "message" && item.message.reaction && (
          <span className="rounded-full border border-border bg-background/60 px-2 py-1 text-sm" title={`Reakce od ${item.message.reaction_by ? partners[item.message.reaction_by].name : "partnera"}`}>
            {item.message.reaction}
          </span>
        )}
      </div>

      {item.type === "anniversary" && (
        <div className="mt-3">
          <p className="font-serif text-2xl">{anniversaryTitle(item.years)}</p>
          <p className="mt-1 text-xs text-muted-foreground">Další kapitola společného příběhu.</p>
        </div>
      )}

      {item.type === "event" && (
        <div className="mt-3">
          <p className="font-serif text-xl">{item.event.title}</p>
          {item.event.notes && <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{item.event.notes}</p>}
          {new Date(item.event.starts_at).getTime() > Date.now() && (
            <span className="mt-2 inline-flex rounded-full bg-gold/10 px-2 py-1 text-[10px] text-gold">Teprve nás čeká</span>
          )}
        </div>
      )}

      {item.type === "kiss" && (
        <p className="mt-3 font-serif text-xl">{kissTitle(item.kiss.kind)}</p>
      )}

      {item.type === "moment" && (
        <div className="mt-3">
          {imageUrl ? (
            <img src={imageUrl} alt={item.moment.caption ?? "Společný moment"} loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" />
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-secondary/45"><ImageIcon className="h-6 w-6 text-muted-foreground" /></div>
          )}
          {item.moment.caption && <p className="mt-3 font-serif text-lg leading-snug">{item.moment.caption}</p>}
          {item.moment.location && (
            <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3 text-gold" />{item.moment.location}</p>
          )}
        </div>
      )}

      {item.type === "message" && (
        <div className="mt-3">
          {parent && (
            <div className="mb-2 border-l-2 border-gold/40 pl-3 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{partners[parent.author].name}: </span>
              {parent.body || (parent.image_path ? "Fotka" : "Vzkaz")}
            </div>
          )}
          {imageUrl && <img src={imageUrl} alt={item.message.body ?? "Fotka ve vzkazu"} loading="lazy" className="mb-3 max-h-72 w-full rounded-xl object-cover" />}
          {item.message.body && (
            <p className={`${expanded ? "" : "line-clamp-4"} whitespace-pre-wrap break-words text-sm leading-relaxed`}>{item.message.body}</p>
          )}
          {isLongMessage && (
            <Button type="button" variant="link" size="sm" onClick={onToggle} className="mt-1 h-auto px-0 text-gold">
              {expanded ? "Skrýt" : "Číst celý vzkaz"}
            </Button>
          )}
        </div>
      )}
    </motion.article>
  );
}

function itemMeta(item: TimelineItem) {
  if (item.type === "moment") return { label: "Moment", icon: ImageIcon, color: "text-her" };
  if (item.type === "message") return { label: "Vzkaz", icon: MessageCircleHeart, color: "text-him" };
  if (item.type === "event") return { label: "Událost", icon: CalendarHeart, color: "text-gold" };
  if (item.type === "kiss") return { label: "Pusinka", icon: Heart, color: "text-primary" };
  return { label: "Výročí", icon: Sparkles, color: "text-gold" };
}

function filterMatches(item: TimelineItem, filter: DiaryFilter) {
  if (item.type === "anniversary") return filter === "events";
  if (filter === "moments") return item.type === "moment";
  if (filter === "messages") return item.type === "message";
  if (filter === "events") return item.type === "event";
  return item.type === "kiss";
}

function itemSearchText(
  item: TimelineItem,
  partners: Record<PartnerId, PartnerInfo>,
  messageById: Map<string, ChatMessage>,
) {
  const author = "author" in item ? partners[item.author].name : "výročí";
  if (item.type === "moment") return `${author} ${item.moment.caption ?? ""} ${item.moment.location ?? ""}`.toLocaleLowerCase("cs-CZ");
  if (item.type === "message") {
    const parent = item.message.reply_to ? messageById.get(item.message.reply_to) : undefined;
    return `${author} ${item.message.body ?? "fotka"} ${item.message.reaction ?? ""} ${parent?.body ?? ""}`.toLocaleLowerCase("cs-CZ");
  }
  if (item.type === "event") return `${author} ${item.event.title} ${item.event.notes ?? ""}`.toLocaleLowerCase("cs-CZ");
  if (item.type === "kiss") return `${author} pusinka ${item.kiss.kind}`.toLocaleLowerCase("cs-CZ");
  return `${item.years} výročí rok`.toLocaleLowerCase("cs-CZ");
}

function createAnniversaries(startDate: string): TimelineItem[] {
  const start = new Date(`${startDate}T12:00:00`);
  if (Number.isNaN(start.getTime())) return [];
  const now = new Date();
  const elapsed = now.getFullYear() - start.getFullYear()
    - (now.getMonth() < start.getMonth() || (now.getMonth() === start.getMonth() && now.getDate() < start.getDate()) ? 1 : 0);
  return Array.from({ length: Math.max(0, elapsed) }, (_, index) => {
    const years = index + 1;
    const date = new Date(start);
    date.setFullYear(start.getFullYear() + years);
    return { id: `anniversary-${years}`, type: "anniversary", date: date.toISOString(), years };
  });
}

function getRelationshipSummary(startDate: string) {
  const start = new Date(`${startDate}T12:00:00`);
  const now = new Date();
  if (Number.isNaN(start.getTime())) {
    return { days: 0, startLabel: "—", nextLabel: "—", nextYears: 1, daysToNext: 0 };
  }
  const days = Math.max(0, Math.floor((now.getTime() - start.getTime()) / 86400000));
  const next = new Date(start);
  next.setFullYear(now.getFullYear());
  if (next.getTime() < now.getTime()) next.setFullYear(now.getFullYear() + 1);
  return {
    days,
    startLabel: start.toLocaleDateString("cs-CZ", { day: "numeric", month: "long", year: "numeric" }),
    nextLabel: next.toLocaleDateString("cs-CZ", { day: "numeric", month: "long" }),
    nextYears: next.getFullYear() - start.getFullYear(),
    daysToNext: Math.max(0, Math.ceil((next.getTime() - now.getTime()) / 86400000)),
  };
}

function formatDiaryDate(iso: string) {
  return new Date(iso).toLocaleString("cs-CZ", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function anniversaryTitle(years: number) {
  if (years === 1) return "Naše první výročí";
  if (years >= 2 && years <= 4) return `${years} roky spolu`;
  return `${years} let spolu`;
}

function kissTitle(kind: string) {
  if (kind === "hug") return "Poslané objetí";
  if (kind === "love") return "Poslané vyznání";
  return "Poslaná pusinka";
}