<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Centralize tactile and sound preferences in the browser-safe sound manager; named patterns and throttling keep feedback consistent without overlapping vibrations.
- Keep device feedback preferences local to each phone; changing sound or vibration should not change the partner's settings.
- Use Radix dialog primitives for the settings overlay so focus trapping, Escape and focus restoration remain accessible.
- Keep appearance in a browser-safe shared provider with phone-local persistence and live system-theme detection; data-theme controls all global surfaces independently of mood accents.
- Render ambient motion through semantic gradient tokens on a single fixed background layer, with a static reduced-motion fallback, to preserve readability and avoid decorative overlays.
- Keep the interactive heart's visuals CSS-driven within a stable design-system Button hit area; reduced motion must retain state feedback without looping transforms.
- Load private photos through authenticated storage downloads into in-memory object URLs (never signed links, never persisted) so storage RLS applies to every request; synchronize phone identity changes across hooks so push subscriptions stay assigned to the selected partner.
- Load bounded chat history newest-first and reverse for display; guard read-receipt attempts to prevent render-driven duplicate writes.
- Expire remote heart-hold signals when heartbeats stop; stop local holds when the page becomes hidden so feedback cannot remain stuck after suspension.
- Keep isolated Bun regression tests under tests/ outside the app compilation graph to avoid test-runtime globals affecting browser and server types.
- Visibility and author-only deletes are enforced by RLS via current_partner() and mirrored in src/lib/together-rules.ts for the UI.
- Push delivery checks the recipient's notification_prefs on the server (sendPush and the cron); categories derive from the push tag via categoryFromTag.
- Plan reminders ride on the existing event-reminders cron route (every 15 min) rather than a separate schedule.
- Each partner signs in with their own account (couple_members.partner); RLS uses public.current_partner() for author/visibility, and NULL partner = legacy shared login kept only for transition.
- Durable offline writes use IndexedDB through saveOrQueue; TanStack mutations use networkMode `always` so queueing runs while offline.
- Home section order/visibility is phone-local (localStorage via src/lib/home-layout.ts); hiding never removes a feature.
- Notification destinations pass safeNotificationPath on the server and a same-origin check in push-sw.js; pushes never open outside sites.
- New date planning calls use the AI Gateway SDK in server-only helpers behind authenticated couple membership checks; stream to completion and validate structured results, because AI must not bypass access or budget/time constraints.
- Push requests reference stored actions or validated dice choices, never caller-supplied notification text; delivery and reminders require active member-owned subscriptions matching the selected partner, while legacy shared accounts retain phone selection.
- Gate private screens on a live membership check (wait while checking, keep saved data hidden but not deleted while unreachable, revoke on a confirmed no) and forget persisted queries and photo URLs on revocation or any sign-out; a session alone never proves access.
- Derive shared goal progress and completion in a database trigger: a step counts only when the other signed-in partner confirms a reported one, the target is fixed at creation; client patches are only requests.

- Treat scheme-unlocked partner tasks as voluntary offers: enforce immutable task content and recipient-only state transitions with RLS and a trigger; the phone-local scheme only unlocks the UI, never grants identity or access.
