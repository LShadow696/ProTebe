import { useHomeLayout, visibleSections } from "@/lib/home-layout";
import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { useQueryClient } from "@tanstack/react-query";
import { CloudCheck, Loader2, RefreshCw, Settings, UserCheck, WifiOff } from "lucide-react";
import { Avatar } from "@/components/protebe/Avatar";
import { BottomNav, type TabId } from "@/components/protebe/BottomNav";

const TAB_ORDER: TabId[] = ["home", "moments", "chat", "wishes", "us"];
const TABLES_FOR_REFRESH = ["couple_settings", "moments", "messages", "moods", "kisses", "wishes", "daily_answers", "promises", "plans", "plan_items", "notification_prefs", "goals", "partner_tasks", "albums"];
import { Chat } from "@/components/protebe/Chat";
import { Counter } from "@/components/protebe/Counter";
import { KissSync } from "@/components/protebe/KissSync";
import { ThinkingOfYou } from "@/components/protebe/ThinkingOfYou";
import { Memories } from "@/components/protebe/Memories";
import { CoupleStats } from "@/components/protebe/CoupleStats";
import { LoveDice } from "@/components/protebe/LoveDice";
import { Lock } from "@/components/protebe/Lock";
import { Moments } from "@/components/protebe/Moments";
import { Profile } from "@/components/protebe/Profile";
import { SettingsModal } from "@/components/protebe/SettingsModal";
import { Wishes } from "@/components/protebe/Wishes";
import { LivePlanCard } from "@/components/protebe/LivePlanCard";
import { MoodOfDay } from "@/components/protebe/MoodOfDay";
import { DailyQuestion } from "@/components/protebe/DailyQuestion";
import { MOODS, isToday, useMoodTheme, useMoods } from "@/lib/mood";
import {
  useCoupleSession,
  useIdentity,
  useKisses,
  useMessages,
  useMoments,
  usePartners,
  usePresence,
  useRealtimeSync,
  useSettings,
  useWishes,
  type PartnerId,
  type SyncStatus,
} from "@/lib/couple";
import { audio } from "@/lib/sound";
import { Button } from "@/components/ui/button";
import { useOfflineQueue } from "@/lib/offline-queue";
import { forgetPrivateData, useMembershipAccess } from "@/lib/couple";
import { MEMBERSHIP_KEY } from "@/lib/access-rules";
import { supabase } from "@/integrations/supabase/client";
import { useIncomingFeedback } from "@/lib/incoming-feedback-hook";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { album?: string } =>
    typeof search["album"] === "string" && search["album"] ? { album: search["album"] } : {},
  staticData: { sitemap: true },
  ssr: false,
  head: () => ({
    meta: [
      { title: "Pro Tebe — František & Michaela" },
      {
        name: "description",
        content:
          "Naše soukromá aplikace: počítadlo vztahu, společné fotky, vzkazy a pusinky v reálném čase mezi našimi telefony.",
      },
      { property: "og:title", content: "Pro Tebe — František & Michaela" },
      {
        property: "og:description",
        content:
          "Počítadlo vztahu, společné momenty a vzkazy, které se okamžitě objeví na druhém telefonu.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://pwnz.shop/" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#130D1C", media: "(prefers-color-scheme: dark)" }, { name: "theme-color", content: "#F8F6F8", media: "(prefers-color-scheme: light)" },
      {
        name: "google-site-verification",
        content: "s8kSOnfW7Q5KBBxvFjqvlDF0Nd8fte_8A-eBVUErkzg",
      },
    ],
    links: [{ rel: "canonical", href: "https://pwnz.shop/" }],

  }),
  component: ProTebe,
});

function ProTebe() {
  const signedIn = useCoupleSession();

  if (signedIn === null) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </main>
    );
  }

  if (!signedIn) return <Lock />;
  return <MemberGate />;
}

function MemberGate() {
  const access = useMembershipAccess(true);
  const queryClient = useQueryClient();
  if (access === "wait") {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center" aria-busy="true">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </main>
    );
  }
  if (access === "revoked") {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-2xl font-semibold">Přístup byl odebrán</h1>
        <p role="alert" className="max-w-xs text-sm text-muted-foreground">Tento účet už nepatří k vašemu společnému prostoru. Uložená data byla z tohoto telefonu smazána.</p>
        <Button type="button" variant="outline" onClick={() => { forgetPrivateData(queryClient); void supabase.auth.signOut(); }}>Odhlásit se</Button>
      </main>
    );
  }
  if (access === "unconfirmed") {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-2xl font-semibold">Čekáme na připojení</h1>
        <p role="status" className="max-w-xs text-sm text-muted-foreground">Než zobrazíme vaše společné věci, potřebujeme online ověřit, že k nim tento účet stále patří. Neodeslané změny zůstávají uložené v telefonu.</p>
        <Button type="button" variant="outline" onClick={() => { void queryClient.refetchQueries({ queryKey: [MEMBERSHIP_KEY] }); }}>Zkusit znovu</Button>
      </main>
    );
  }
  return <App />;
}

function App() {
  const [homeLayout] = useHomeLayout();
  const queryClient = useQueryClient();
  const { identity, ready, choose, locked } = useIdentity();
  const [tab, setTab] = useState<TabId>("home");
  const [direction, setDirection] = useState(1);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const refreshed = () => {
      void Promise.all(TABLES_FOR_REFRESH.map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
    };
    window.addEventListener("protebe-offline-flushed", refreshed);
    return () => window.removeEventListener("protebe-offline-flushed", refreshed);
  }, [queryClient]);

  const syncStatus = useRealtimeSync(true);
  const offlineQueue = useOfflineQueue(true);
  const settingsQuery = useSettings(true);
  const partners = usePartners(settingsQuery.data);
  const momentsQuery = useMoments(true);
  const messagesQuery = useMessages(true);
  const kissesQuery = useKisses(true);
  useIncomingFeedback(identity, messagesQuery.data, kissesQuery.data, partners);
  const presenceQuery = usePresence(true, identity);
  const wishesQuery = useWishes(true);
  const moodsQuery = useMoods(true);
  const myMoodRow = moodsQuery.data?.find((r) => r.partner === identity);
  useMoodTheme(myMoodRow && isToday(myMoodRow.updated_at) && MOODS[myMoodRow.mood] ? myMoodRow.mood : null);

  const refresh = (key: string) => queryClient.invalidateQueries({ queryKey: [key] });

  if (!ready) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </main>
    );
  }

  if (!identity) {
    return <IdentityPicker partners={partners} onChoose={choose} />;
  }

  const settings = settingsQuery.data;
  const settingsFailed = settingsQuery.isError && !settings;
  const relevantQueries = tab === "chat" ? [messagesQuery] : tab === "moments" ? [momentsQuery] : tab === "wishes" ? [wishesQuery] : tab === "us" ? [settingsQuery, kissesQuery, messagesQuery, momentsQuery] : [settingsQuery, momentsQuery, kissesQuery, moodsQuery];
  const failedQueries = relevantQueries.filter((query) => query.isError);
  const compactHeader = tab !== "home";

  return (
    <main className="relative min-h-[100dvh] overflow-x-clip pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
      <div className="glow-top pointer-events-none fixed inset-0 -z-10" />
      <div className="glow-bottom pointer-events-none fixed inset-0 -z-10" />

      <OfflineBanner
        pending={offlineQueue.pending}
        syncing={offlineQueue.syncing}
        error={offlineQueue.lastError}
        onRetry={() => {
          void offlineQueue.flush().then(() => {
            void Promise.all(TABLES_FOR_REFRESH.map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
          });
        }}
      />

      <div className="mx-auto w-full max-w-md px-4 sm:px-5">
        <header className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 ${compactHeader ? "pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]" : "pb-6 pt-[max(1rem,env(safe-area-inset-top))]"}`}>
          {compactHeader ? (
            <div className="flex min-w-0 items-baseline gap-2">
              <h1 className="truncate font-serif text-xl leading-tight">Pro Tebe</h1>
              <SyncIndicator status={syncStatus} />
            </div>
          ) : (
            <div className="min-w-0">
              <h1 className="truncate font-serif text-[2rem] leading-tight">Pro Tebe</h1>
              <div className="mt-2 flex min-w-0 items-center gap-2">
                <p className="editorial-label">Jen pro náš vztah</p>
                <SyncIndicator status={syncStatus} />
              </div>
            </div>
          )}
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              type="button"
              onClick={() => { audio.haptic("selection"); setSettingsOpen(true); }}
              aria-label="Nastavení"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card/70 text-foreground backdrop-blur-xl active:scale-95"
            >
              <Settings className="h-4 w-4" />
            </Button>
            <Avatar partner={identity} info={partners[identity]} size="sm" />
          </div>
        </header>

        {failedQueries.length > 0 && (
          <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 p-3">
            <p className="text-sm text-destructive">Některá společná data se nepodařilo načíst.</p>
            <Button variant="outline" size="sm" onClick={() => { void Promise.all(failedQueries.map((query) => query.refetch())); }}>
              <RefreshCw className="h-4 w-4" /> Zkusit znovu
            </Button>
          </div>
        )}

        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={tab}
            custom={direction}
            variants={{
              enter: (d: number) => ({ opacity: 0, x: d * 28, scale: 0.99, filter: "blur(3px)" }),
              center: { opacity: 1, x: 0, scale: 1, filter: "blur(0px)" },
              exit: (d: number) => ({ opacity: 0, x: d * -20, scale: 0.99, filter: "blur(2px)" }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: "spring", stiffness: 420, damping: 40, mass: 0.7, opacity: { duration: 0.18 } }}
          >
            {tab === "home" && (
              <div className="stagger space-y-5">
                {settings ? (
                  <Counter
                    startDate={settings.start_date}
                    onEdit={() => setSettingsOpen(true)}
                  />
                ) : settingsFailed ? (
                  <div className="card-soft rounded-2xl p-6 text-center">
                    <p className="font-serif text-xl">Nepodařilo se načíst naše data</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Zkontroluj připojení a zkus to znovu.
                    </p>
                    <button
                      type="button"
                      onClick={() => void settingsQuery.refetch()}
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground active:scale-95"
                    >
                      <RefreshCw className="h-4 w-4" /> Zkusit znovu
                    </button>
                  </div>
                ) : (
                  <SkeletonCard />
                )}
                {visibleSections(homeLayout).map((id) => (
                  <div key={id}>
                    {id === "live" && <LivePlanCard me={identity} partners={partners} presence={presenceQuery.data ?? []} />}
                    {id === "thinking" && <ThinkingOfYou me={identity} partners={partners} kisses={kissesQuery.data ?? []} />}
                    {id === "memories" && <Memories moments={momentsQuery.data ?? []} />}
                    {id === "mood" && <MoodOfDay me={identity} partners={partners} moods={moodsQuery.data ?? []} />}
                    {id === "question" && <DailyQuestion me={identity} partners={partners} />}
                    {id === "kiss" && (
                      <KissSync
                        me={identity}
                        partners={partners}
                        kisses={kissesQuery.data ?? []}
                        presence={presenceQuery.data ?? []}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            {tab === "moments" && (
              <Moments
                me={identity}
                partners={partners}
                moments={momentsQuery.data ?? []}
                onChanged={() => refresh("moments")}
              />
            )}

            {tab === "chat" && (
              <Chat
                me={identity}
                partners={partners}
                messages={messagesQuery.data ?? []}
                loading={messagesQuery.isLoading}
              />
            )}


            {tab === "wishes" && (
              <Wishes
                me={identity}
                partners={partners}
                wishes={wishesQuery.data ?? []}
                loading={wishesQuery.isLoading}
              />
            )}

            {tab === "us" && (
              <div className="stagger space-y-4">
              <CoupleStats
                kisses={kissesQuery.data ?? []}
                messages={messagesQuery.data ?? []}
                moments={momentsQuery.data ?? []}
              />
              <LoveDice me={identity} partners={partners} />
              <Profile
                me={identity}
                partners={partners}
                presence={presenceQuery.data ?? []}
                momentsCount={momentsQuery.data?.length ?? 0}
                messagesCount={messagesQuery.data?.length ?? 0}
                switchLocked={locked}
                onSwitch={(id) => {
                  choose(id);
                  audio.haptic(40);
                }}
                onOpenSettings={() => setSettingsOpen(true)}
                onChanged={() => refresh("couple_settings")}
              />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {settingsOpen && settings && (
          <SettingsModal
            settings={settings}
            partners={partners}
            onClose={() => setSettingsOpen(false)}
            onSaved={() => refresh("couple_settings")}
          />
        )}
      </AnimatePresence>

      <BottomNav
        active={tab}
        onChange={(next) => { setDirection(TAB_ORDER.indexOf(next) >= TAB_ORDER.indexOf(tab) ? 1 : -1); setTab(next); window.scrollTo({ top: 0, behavior: "instant" }); }}
        unread={
          tab === "chat"
            ? 0
            : (messagesQuery.data ?? []).filter(
                (m) => m.author !== identity && !m.read_at,
              ).length
        }
      />
    </main>
  );
}

function SkeletonCard() {
  return (
    <div className="card-soft flex h-56 items-center justify-center rounded-2xl">
      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
    </div>
  );
}

function IdentityPicker({
  partners,
  onChoose,
}: {
  partners: Record<PartnerId, { name: string; fullName: string; nickname: string; avatarUrl: string; facebookUrl: string; instagramUrl: string }>;
  onChoose: (id: PartnerId) => void;
}) {
  const ids: PartnerId[] = ["frantisek", "michaela"];
  return (
    <main className="relative flex min-h-[100dvh] items-center justify-center px-6">
      <div className="glow-top pointer-events-none fixed inset-0 -z-10" />
      <div className="card-soft w-full max-w-sm rounded-2xl p-7 text-center">
        <p className="editorial-label">Pro Tebe</p>
        <h2 className="mt-3 font-serif text-3xl">Kdo drží tento telefon?</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Volbu můžeš kdykoliv změnit v záložce „My dva“.
        </p>
        <div className="mt-5 space-y-3">
          {ids.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                audio.playChime();
                audio.haptic(50);
                onChoose(id);
              }}
              className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left active:scale-95 ${
                id === "frantisek"
                  ? "border-him/40 bg-him/10"
                  : "border-her/40 bg-her/10"
              }`}
            >
              <span className="flex items-center gap-3">
                <Avatar partner={id} info={partners[id]} size="md" />
                <span>
                  <span className="block text-sm font-semibold">{partners[id].fullName}</span>
                  <span className="block text-xs text-muted-foreground">
                    {partners[id].nickname}
                  </span>
                </span>
              </span>
              <UserCheck className="h-5 w-5 text-gold" />
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}

function OfflineBanner({ pending, syncing, error, onRetry }: {
  pending: number;
  syncing: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  const [offline, setOffline] = useState(
    typeof navigator !== "undefined" ? !navigator.onLine : false,
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  if (!offline && pending === 0) return null;
  return (
    <div role="status" className={`sticky top-0 z-40 flex min-h-9 items-center justify-center gap-2 px-3 py-2 text-center text-xs ${offline ? "bg-destructive/90 text-destructive-foreground" : "bg-gold/20 text-foreground"}`}>
      {offline ? <WifiOff className="h-3.5 w-3.5 shrink-0" /> : <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${syncing ? "animate-spin" : ""}`} />}
      <span>
        {offline
          ? `Bez připojení — ${pending > 0 ? `${pending} změn čeká v telefonu` : "zobrazená data nemusí být aktuální"}`
          : syncing
            ? `Odesílám ${pending} uložených změn…`
            : `${pending} změn čeká na odeslání.`}
        {error ? ` ${error}` : ""}
      </span>
      {!offline && !syncing && pending > 0 && (
        <button type="button" onClick={onRetry} className="min-h-7 shrink-0 rounded-full border border-border px-2.5 font-medium">
          Odeslat
        </button>
      )}
    </div>
  );
}

function SyncIndicator({ status }: { status: SyncStatus }) {
  const connected = status === "synced";
  const offline = status === "offline";
  const Icon = connected ? CloudCheck : offline ? WifiOff : RefreshCw;
  const label = connected
    ? "Synchronizováno"
    : offline
      ? "Bez připojení"
      : status === "error"
        ? "Obnovuji spojení"
        : "Připojuji";

  return (
    <span
      role="status"
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[10px] font-medium ${
        connected ? "text-success" : offline ? "text-destructive" : "text-gold"
      }`}
    >
      <Icon className={`h-3 w-3 ${!connected && !offline ? "animate-spin" : ""}`} />
      {label}
    </span>
  );
}
