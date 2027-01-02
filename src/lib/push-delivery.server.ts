import { buildPushPayload } from "@block65/webcrypto-web-push";
import { discreetPushContent, pushTtlSeconds, safeNotificationPath } from "@/lib/together-rules";
import type { VapidCredentials } from "@/lib/vapid.server";

type Admin = (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"];

export interface PushSubscriptionRow {
  endpoint: string;
  p256dh: string;
  auth: string;
  partner?: string;
  discreet?: boolean;
}

export interface WebPushMessage {
  title: string;
  body: string;
  tag: string;
  url?: string;
  notificationId?: string;
}

export type PushDeliveryStatus = "sent" | "failed" | "stale";

/** Sends one encrypted push, applying the recipient device's privacy and expiry policy. */
export async function deliverWebPush(
  admin: Admin,
  row: PushSubscriptionRow,
  message: WebPushMessage,
  credentials: VapidCredentials,
): Promise<PushDeliveryStatus> {
  const ttl = pushTtlSeconds(message.tag);
  const content = row.discreet ? discreetPushContent() : { title: message.title, body: message.body };
  const payload = await buildPushPayload(
    {
      data: {
        ...content,
        tag: message.tag,
        url: safeNotificationPath(message.url),
        discreet: row.discreet === true,
        sentAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + ttl * 1000).toISOString(),
        ...(message.notificationId ? { notificationId: message.notificationId } : {}),
      },
      options: { ttl, urgency: "high" },
    },
    {
      endpoint: row.endpoint,
      expirationTime: null,
      keys: { p256dh: row.p256dh, auth: row.auth },
    },
    credentials,
  );

  const send = () => fetch(row.endpoint, {
    method: payload.method,
    headers: payload.headers,
    body: payload.body as unknown as BodyInit,
    signal: AbortSignal.timeout(10000),
  });
  let response = await send().catch(() => null);
  if (!response || response.status === 429 || response.status >= 500) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    response = await send().catch(() => null);
  }

  if (!response) return "failed";
  if (response.status === 404 || response.status === 410) {
    await admin.from("push_subscriptions").delete().eq("endpoint", row.endpoint);
    return "stale";
  }
  if (!response.ok) {
    console.error(`Push failed [${response.status}]: ${await response.text()}`);
    return "failed";
  }

  await admin
    .from("push_subscriptions")
    .update({ last_delivered_at: new Date().toISOString() })
    .eq("endpoint", row.endpoint);
  return "sent";
}
