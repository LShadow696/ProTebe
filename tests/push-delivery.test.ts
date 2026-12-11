import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";

const payloads: Array<{ data: Record<string, unknown>; options: { ttl: number } }> = [];
mock.module("@block65/webcrypto-web-push", () => ({
  buildPushPayload: async (input: { data: Record<string, unknown>; options: { ttl: number } }) => {
    payloads.push(input);
    return { method: "POST", headers: {}, body: "encrypted" };
  },
}));

const { deliverWebPush } = await import("../src/lib/push-delivery.server");
const credentials = { subject: "mailto:test@example.com", publicKey: "public", privateKey: "private" };
const subscription = { endpoint: "https://push.example/device", p256dh: "key", auth: "auth", discreet: false };
const message = { title: "Soukromý název", body: "Soukromý obsah", tag: "chat", notificationId: "write-1" };
const originalFetch = globalThis.fetch;

function adminDouble() {
  const updates: Array<Record<string, unknown>> = [];
  const deleted: string[] = [];
  const admin = {
    from: () => ({
      update: (row: Record<string, unknown>) => ({
        eq: async (_column: string, endpoint: string) => { updates.push({ ...row, endpoint }); return { error: null }; },
      }),
      delete: () => ({
        eq: async (_column: string, endpoint: string) => { deleted.push(endpoint); return { error: null }; },
      }),
    }),
  };
  return { admin: admin as never, updates, deleted };
}

beforeEach(() => { payloads.length = 0; });
afterEach(() => { globalThis.fetch = originalFetch; });

describe("push delivery", () => {
  test("a discreet device receives neither the private title nor its body", async () => {
    globalThis.fetch = mock(async () => new Response(null, { status: 201 }));
    const { admin, updates } = adminDouble();
    const status = await deliverWebPush(admin, { ...subscription, discreet: true }, message, credentials);
    expect(status).toBe("sent");
    expect(payloads[0]?.data.title).toBe("Pro Tebe 💗");
    expect(payloads[0]?.data.body).toBe("Nové upozornění jen pro vás dva");
    expect(JSON.stringify(payloads[0]?.data)).not.toContain("Soukromý");
    expect(updates[0]?.["last_delivered_at"]).toBeString();
  });

  test("a regular device keeps its content and gets a stable deduplication id", async () => {
    globalThis.fetch = mock(async () => new Response(null, { status: 201 }));
    const { admin } = adminDouble();
    await deliverWebPush(admin, subscription, message, credentials);
    expect(payloads[0]?.data.title).toBe("Soukromý název");
    expect(payloads[0]?.data.body).toBe("Soukromý obsah");
    expect(payloads[0]?.data.notificationId).toBe("write-1");
    expect(payloads[0]?.options.ttl).toBe(21600);
  });

  test("a temporary service failure is retried once", async () => {
    let calls = 0;
    globalThis.fetch = mock(async () => {
      calls += 1;
      return new Response(null, { status: calls === 1 ? 500 : 201 });
    });
    const { admin } = adminDouble();
    const status = await deliverWebPush(admin, subscription, message, credentials);
    expect(status).toBe("sent");
    expect(calls).toBe(2);
  });

  test("an expired subscription is removed", async () => {
    globalThis.fetch = mock(async () => new Response(null, { status: 410 }));
    const { admin, deleted } = adminDouble();
    const status = await deliverWebPush(admin, subscription, message, credentials);
    expect(status).toBe("stale");
    expect(deleted).toEqual([subscription.endpoint]);
  });
});
