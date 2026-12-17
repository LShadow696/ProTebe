import { describe, expect, test } from "bun:test";
import { canEdit, categoryFromTag, discreetPushContent, dueReminder, isPushExpired, isVisibleTo, livePlan, pushTtlSeconds, shouldNotify } from "../src/lib/together-rules";

const NOW = new Date("2026-12-11T18:00:00").getTime();

describe("visibility", () => {
  test("author always sees own private item", () => {
    expect(isVisibleTo({ author: "frantisek", visibility: "private" }, "frantisek", NOW)).toBe(true);
  });
  test("partner never sees private item", () => {
    expect(isVisibleTo({ author: "frantisek", visibility: "private" }, "michaela", NOW)).toBe(false);
  });
  test("partner sees 'later' item only after reveal date", () => {
    const item = { author: "frantisek", visibility: "later", reveal_at: "2026-12-12T10:00:00" };
    expect(isVisibleTo(item, "michaela", NOW)).toBe(false);
    expect(isVisibleTo(item, "michaela", new Date("2026-12-12T11:00:00").getTime())).toBe(true);
  });
  test("shared item is visible to partner", () => {
    expect(isVisibleTo({ author: "michaela", visibility: "shared" }, "frantisek", NOW)).toBe(true);
  });
});

test("only the author can edit", () => {
  expect(canEdit({ author: "michaela" }, "michaela")).toBe(true);
  expect(canEdit({ author: "michaela" }, "frantisek")).toBe(false);
});

describe("notification preferences", () => {
  test("switched-off category is not delivered", () => {
    expect(shouldNotify([{ category: "dice", enabled: false }], categoryFromTag("dice"))).toBe(false);
  });
  test("categories are on by default", () => {
    expect(shouldNotify([], categoryFromTag("message"))).toBe(true);
  });
  test("short-lived heart signals expire after five minutes", () => {
    expect(pushTtlSeconds("kiss")).toBe(300);
  });
  test("messages remain deliverable for six hours", () => {
    expect(pushTtlSeconds("chat")).toBe(21600);
  });
  test("plan reminders remain deliverable for three hours", () => {
    expect(pushTtlSeconds("plan-123-start")).toBe(10800);
  });
  test("discreet content never includes the original title or body", () => {
    const content = discreetPushContent();
    expect(content.title).toBe("Pro Tebe 💗");
    expect(content.body).not.toContain("soukromý");
  });
  test("expired pushes are dropped only at their expiry boundary", () => {
    expect(isPushExpired("2026-12-11T18:05:00.000Z", NOW)).toBe(false);
    expect(isPushExpired("2026-12-11T18:00:00.000Z", NOW)).toBe(true);
    expect(isPushExpired(null, NOW)).toBe(false);
  });
});

describe("plans", () => {
  const base = { done: false, reminded_day_at: null, reminded_at: null, started_notified_at: null };
  test("reminders: a day before, an hour before, at start", () => {
    expect(dueReminder({ ...base, starts_at: "2026-12-12T12:00:00" }, NOW)).toBe("day");
    expect(dueReminder({ ...base, starts_at: "2026-12-11T18:30:00" }, NOW)).toBe("hour");
    expect(dueReminder({ ...base, starts_at: "2026-12-11T17:55:00" }, NOW)).toBe("start");
    expect(dueReminder({ ...base, starts_at: "2026-12-11T17:55:00", started_notified_at: "x" }, NOW)).toBe(null);
  });
  test("live card shows today's or running plan", () => {
    const p = livePlan([
      { id: "tomorrow", starts_at: "2026-12-12T20:00:00", done: false },
      { id: "tonight", starts_at: "2026-12-11T21:00:00", done: false },
    ], NOW);
    expect(p?.id).toBe("tonight");
  });
});

describe("notification destinations", () => {
  test("pages inside the app are kept", async () => {
    const { safeNotificationPath } = await import("../src/lib/together-rules");
    expect(safeNotificationPath("/")).toBe("/");
    expect(safeNotificationPath("/?tab=chat#top")).toBe("/?tab=chat#top");
    expect(safeNotificationPath(undefined)).toBe("/");
  });
  test("outside sites and tricks fall back to Home", async () => {
    const { safeNotificationPath } = await import("../src/lib/together-rules");
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "evil.example/x", "/\t/evil.example", " https://evil.example", "data:text/html,x"]) {
      expect(safeNotificationPath(bad)).toBe("/");
    }
  });
});
