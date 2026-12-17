/* Service worker only for push notifications (no app caching). */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

const DB_NAME = "protebe-push";
const STORE = "seen";
const DEDUP_WINDOW = 24 * 60 * 60 * 1000;

function openPushDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function isDuplicate(id) {
  if (!id) return false;
  try {
    const db = await openPushDatabase();
    const previous = await new Promise((resolve, reject) => {
      const request = db.transaction(STORE, "readonly").objectStore(STORE).get(id);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const now = Date.now();
    if (typeof previous === "number" && now - previous < DEDUP_WINDOW) {
      db.close();
      return true;
    }
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, "readwrite");
      transaction.objectStore(STORE).put(now, id);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  } catch {
    // A privacy-mode storage failure must never prevent the notification itself.
  }
  return false;
}

async function showPush(payload) {
  if (payload.expiresAt) {
    const expiry = new Date(payload.expiresAt).getTime();
    if (Number.isFinite(expiry) && expiry <= Date.now()) return;
  }
  const tag = payload.tag || "protebe";
  const dedupId = payload.notificationId || ((tag.startsWith("plan-") || tag.startsWith("event-")) ? tag : "");
  if (await isDuplicate(dedupId)) return;

  const title = payload.title || "Pro Tebe 💗";
  await self.registration.showNotification(title, {
    body: payload.body || "",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    lang: "cs-CZ",
    timestamp: payload.sentAt ? new Date(payload.sentAt).getTime() : Date.now(),
    tag,
    renotify: true,
    vibrate: [40, 60, 40],
    data: { url: payload.url || "/" },
  });
}

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: "Pro Tebe", body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(showPush(payload));
});

/** A notification may only open this app; any outside address falls back to Home. */
function sameOriginTarget(value) {
  const home = self.location.origin + "/";
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return home;
  try {
    const parsed = new URL(value, self.location.origin);
    return parsed.origin === self.location.origin ? parsed.href : home;
  } catch {
    return home;
  }
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = sameOriginTarget(event.notification.data && event.notification.data.url);
  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of clientList) {
        if ("focus" in client) {
          if ("navigate" in client) {
            try { await client.navigate(target); } catch { /* ignore */ }
          }
          await client.focus();
          return;
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});
