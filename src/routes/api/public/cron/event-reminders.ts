import { createFileRoute } from "@tanstack/react-router";

interface EventRow {
  id: string;
  title: string;
  notes: string | null;
  starts_at: string;
  all_day: boolean;
  remind_minutes: number;
}

export const Route = createFileRoute("/api/public/cron/event-reminders")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = request.headers.get("Authorization") ?? "";
        const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: secretRow } = await supabaseAdmin
          .from("app_secrets")
          .select("value")
          .eq("name", "cron_token")
          .maybeSingle();
        if (!secretRow || token !== secretRow.value) {
          return new Response("Unauthorized", { status: 401 });
        }

        const now = Date.now();
        const horizon = new Date(now + 8 * 24 * 3600_000).toISOString();
        const { data: events, error } = await supabaseAdmin
          .from("events")
          .select("id, title, notes, starts_at, all_day, remind_minutes")
          .eq("done", false)
          .is("reminded_at", null)
          .gte("starts_at", new Date(now - 3600_000).toISOString())
          .lte("starts_at", horizon);
        if (error) return Response.json({ error: error.message }, { status: 500 });

        const due = ((events ?? []) as EventRow[]).filter((e) => {
          if (e.remind_minutes < 0) return false;
          const start = new Date(e.starts_at).getTime();
          return start - e.remind_minutes * 60_000 <= now;
        });
        const planSent = await sendPlanReminders(supabaseAdmin, now);
        if (due.length === 0) return Response.json({ sent: 0, plans: planSent });

        const { getVapidCredentials } = await import("@/lib/vapid.server");
        const credentials = getVapidCredentials();
        if (!credentials) {
          return Response.json({ error: "push-not-configured" }, { status: 500 });
        }
        const { subject, publicKey, privateKey } = credentials;

        const { data: subs } = await supabaseAdmin
          .from("push_subscriptions")
          .select("endpoint, p256dh, auth");

        const { buildPushPayload } = await import("@block65/webcrypto-web-push");
        const stale: string[] = [];
        let sent = 0;

        for (const event of due) {
          const start = new Date(event.starts_at);
          const when = start.toLocaleString("cs-CZ", {
            weekday: "long",
            day: "numeric",
            month: "long",
            ...(event.all_day ? {} : { hour: "2-digit", minute: "2-digit" }),
            timeZone: "Europe/Prague",
          });
          const notes = (event.notes ?? "").trim();
          const description = notes
            ? ` · ${notes.slice(0, 140)}${notes.length > 140 ? "…" : ""}`
            : "";
          for (const sub of subs ?? []) {
            try {
              const payload = await buildPushPayload(
                {
                  data: {
                    // Hlavní titulek = název události, tělo = datum a popis.
                    title: `⏰ ${event.title}`,
                    body: event.all_day
                      ? `Celodenní · ${when}${description}`
                      : `${when}${description}`,
                    tag: `event-${event.id}`,
                    url: "/",
                  },
                  options: { ttl: 6 * 60 * 60, urgency: "high" },
                },
                {
                  endpoint: sub.endpoint,
                  expirationTime: null,
                  keys: { p256dh: sub.p256dh, auth: sub.auth },
                },
                { subject, publicKey, privateKey },
              );
              const res = await fetch(sub.endpoint, {
                method: payload.method,
                headers: payload.headers,
                body: payload.body as unknown as BodyInit,
              });
              if (res.status === 404 || res.status === 410) stale.push(sub.endpoint);
              else if (res.ok) sent += 1;
            } catch (e) {
              console.error("Reminder push failed", e);
            }
          }
          await supabaseAdmin
            .from("events")
            .update({ reminded_at: new Date(now).toISOString() })
            .eq("id", event.id);
        }

        if (stale.length > 0) {
          await supabaseAdmin.from("push_subscriptions").delete().in("endpoint", stale);
        }

        return Response.json({ sent, events: due.length, plans: planSent });
      },
    },
  },
});

type Admin = (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"];

/** Plan reminders: a day before, an hour before and at the start, respecting visibility and each partner's preferences. */
async function sendPlanReminders(admin: Admin, now: number): Promise<number> {
  const { dueReminder, isVisibleTo, shouldNotify } = await import("@/lib/together-rules");
  const { data: plans } = await admin
    .from("plans")
    .select("*")
    .eq("done", false)
    .gte("starts_at", new Date(now - 3 * 3600_000).toISOString())
    .lte("starts_at", new Date(now + 25 * 3600_000).toISOString());
  const due = (plans ?? []).map((p) => ({ plan: p, kind: dueReminder(p, now) })).filter((d) => d.kind);
  if (due.length === 0) return 0;

  const { getVapidCredentials } = await import("@/lib/vapid.server");
  const credentials = getVapidCredentials();
  if (!credentials) return 0;
  const { buildPushPayload } = await import("@block65/webcrypto-web-push");
  const { data: subs } = await admin.from("push_subscriptions").select("endpoint, p256dh, auth, partner");
  const { data: prefs } = await admin.from("notification_prefs").select("partner, category, enabled");
  let sent = 0;

  for (const { plan, kind } of due) {
    const when = new Date(plan.starts_at).toLocaleString("cs-CZ", {
      weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Prague",
    });
    const title = kind === "start" ? `💞 Začíná: ${plan.title}` : kind === "hour" ? `⏳ Za hodinu: ${plan.title}` : `📅 Zítra: ${plan.title}`;
    const body = `${when}${plan.notes ? ` · ${plan.notes.slice(0, 120)}` : ""}`;
    for (const sub of subs ?? []) {
      const partner = sub.partner === "michaela" ? "michaela" : "frantisek";
      if (!isVisibleTo(plan, partner, now)) continue;
      if (!shouldNotify((prefs ?? []).filter((p) => p.partner === partner), "plans")) continue;
      try {
        const payload = await buildPushPayload(
          { data: { title, body, tag: `plan-${plan.id}-${kind}`, url: "/" }, options: { ttl: 3 * 3600, urgency: "high" } },
          { endpoint: sub.endpoint, expirationTime: null, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          credentials,
        );
        const res = await fetch(sub.endpoint, { method: payload.method, headers: payload.headers, body: payload.body as unknown as BodyInit });
        if (res.status === 404 || res.status === 410) await admin.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
        else if (res.ok) sent += 1;
      } catch (e) {
        console.error("Plan reminder failed", e);
      }
    }
    const stamp = new Date(now).toISOString();
    const patch = kind === "start" ? { started_notified_at: stamp, reminded_at: plan.reminded_at ?? stamp, reminded_day_at: plan.reminded_day_at ?? stamp }
      : kind === "hour" ? { reminded_at: stamp, reminded_day_at: plan.reminded_day_at ?? stamp }
      : { reminded_day_at: stamp };
    await admin.from("plans").update(patch).eq("id", plan.id);
  }
  return sent;
}
