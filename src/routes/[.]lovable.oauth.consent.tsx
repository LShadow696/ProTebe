import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Heart, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { unlockWithCode } from "@/lib/couple";

interface OAuthResult {
  redirect_url?: string;
  redirect_to?: string;
  client?: { name?: string } | null;
}

interface OAuthApi {
  getAuthorizationDetails: (id: string) => Promise<{ data: OAuthResult | null; error: Error | null }>;
  approveAuthorization: (id: string) => Promise<{ data: OAuthResult | null; error: Error | null }>;
  denyAuthorization: (id: string) => Promise<{ data: OAuthResult | null; error: Error | null }>;
}

const oauth = () => (supabase.auth as unknown as { oauth: OAuthApi }).oauth;

export const Route = createFileRoute("/.lovable/oauth/consent")({
  ssr: false,
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>) => ({
    authorization_id: typeof s["authorization_id"] === "string" ? s["authorization_id"] : "",
  }),
  head: () => ({
    meta: [
      { title: "Povolit přístup — Pro Tebe" },
      { name: "description", content: "Schválení přístupu aplikace k naší soukromé aplikaci Pro Tebe." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Povolit přístup — Pro Tebe" },
      { property: "og:description", content: "Schválení přístupu aplikace k naší soukromé aplikaci Pro Tebe." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Consent,
});

function Consent() {
  const { authorization_id } = Route.useSearch();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [details, setDetails] = useState<OAuthResult | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const { data } = await supabase.auth.getSession();
      setSignedIn(Boolean(data.session));
    })();
  }, []);

  useEffect(() => {
    if (!signedIn || !authorization_id) return;
    void (async () => {
      const { data, error: err } = await oauth().getAuthorizationDetails(authorization_id);
      if (err) {
        setError(err.message);
        return;
      }
      const immediate = data?.redirect_url ?? data?.redirect_to;
      if (immediate && !data?.client) {
        window.location.href = immediate;
        return;
      }
      setDetails(data);
    })();
  }, [signedIn, authorization_id]);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result = await unlockWithCode(code);
    setBusy(false);
    if (result.ok) setSignedIn(true);
    else setError("Tento kód nesedí, zkus to znovu.");
  };

  const decide = async (approve: boolean) => {
    setBusy(true);
    setError(null);
    const { data, error: err } = approve
      ? await oauth().approveAuthorization(authorization_id)
      : await oauth().denyAuthorization(authorization_id);
    if (err) {
      setBusy(false);
      setError(err.message);
      return;
    }
    const target = data?.redirect_url ?? data?.redirect_to;
    if (!target) {
      setBusy(false);
      setError("Server nevrátil adresu pro návrat.");
      return;
    }
    window.location.href = target;
  };

  return (
    <main className="relative flex min-h-[100dvh] flex-col items-center justify-center px-6">
      <div className="glow-top pointer-events-none fixed inset-0 -z-10" />
      <div className="glow-bottom pointer-events-none fixed inset-0 -z-10" />

      <div className="card-soft w-full max-w-sm rounded-2xl p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold/25 bg-secondary/35">
          <Heart className="h-6 w-6 fill-primary/30 text-primary" />
        </div>

        {!authorization_id ? (
          <p className="mt-6 text-sm text-muted-foreground">
            Chybí údaje o žádosti o přístup. Zkus to znovu z aplikace, kterou chceš propojit.
          </p>
        ) : signedIn === null ? (
          <p className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Načítám…
          </p>
        ) : !signedIn ? (
          <form onSubmit={signIn}>
            <h1 className="mt-5 font-serif text-3xl italic">Přihlas se</h1>
            <p className="mt-3 text-xs text-muted-foreground">
              Zadej náš tajný kód, ať můžeš povolit přístup.
            </p>
            <input
              type="password"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoComplete="current-password"
              placeholder="tajný kód"
              className="mt-6 w-full rounded-xl border border-input bg-secondary/40 px-4 py-3.5 text-center text-base outline-none focus:ring-2 focus:ring-ring"
            />
            {error && <p className="mt-3 text-xs text-destructive">{error}</p>}
            <button
              type="submit"
              disabled={busy || !code.trim()}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-4 text-xs font-semibold uppercase text-primary-foreground active:scale-95 disabled:opacity-50"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Odemknout
            </button>
          </form>
        ) : !details ? (
          <p className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Načítám žádost…
            {error && <span className="text-destructive">{error}</span>}
          </p>
        ) : (
          <>
            <h1 className="mt-5 font-serif text-3xl italic">
              Povolit {details.client?.name ?? "aplikaci"}?
            </h1>
            <p className="mt-3 text-xs text-muted-foreground">
              {details.client?.name ?? "Tato aplikace"} bude moct číst a přidávat naše vzkazy,
              momenty, plány a přání — stejně jako ty v aplikaci.
            </p>
            {error && <p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}
            <button
              type="button"
              disabled={busy}
              onClick={() => void decide(true)}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-4 text-xs font-semibold uppercase text-primary-foreground active:scale-95 disabled:opacity-50"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Povolit
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void decide(false)}
              className="mt-3 w-full rounded-xl border border-input py-3.5 text-xs font-semibold uppercase text-muted-foreground active:scale-95 disabled:opacity-50"
            >
              Odmítnout
            </button>
          </>
        )}
      </div>
    </main>
  );
}
