import { expect, test } from "bun:test";
import { pushRequestSchema, pushRequestForWrite, recordPushContent, subscriptionMatchesMember } from "../src/lib/push-request";
import { verifiedDiceValues } from "../src/lib/dice-rules";

const id = "11111111-1111-4111-8111-111111111111";
test("subscriptions are delivered only for active matching members, with legacy phone selection preserved", () => {
  const member = { user_id: id, partner: "frantisek" };
  expect(subscriptionMatchesMember({ user_id: id, partner: "frantisek" }, [member])).toBe(true);
  expect(subscriptionMatchesMember({ user_id: id, partner: "michaela" }, [member])).toBe(false);
  expect(subscriptionMatchesMember({ user_id: id, partner: "frantisek" }, [])).toBe(false);
  expect(subscriptionMatchesMember({ user_id: id, partner: "michaela" }, [{ user_id: id, partner: null }])).toBe(true);
});
test("push calls cannot supply arbitrary titles, text or recipients", () => {
  expect(pushRequestSchema.safeParse({ kind: "thinking", actor: "frantisek", title: "fake", body: "fake", to: "frantisek" }).success).toBe(false);
  expect(pushRequestSchema.safeParse({ kind: "record", actor: "frantisek", table: "messages", id }).success).toBe(true);
});
test("offline notifications reference the saved row rather than client text", () => {
  expect(pushRequestForWrite({ table: "messages", row: { id, body: "hello" } }, "frantisek")).toEqual({ kind: "record", actor: "frantisek", table: "messages", id });
  expect(pushRequestForWrite({ table: "messages", row: {} }, "frantisek")).toBeNull();
});
test("messages are generated from their saved author and body", () => {
  expect(recordPushContent("messages", { author: "frantisek", body: "Ahoj" }, "frantisek", "Partner").body).toBe("Ahoj");
  expect(() => recordPushContent("messages", { author: "michaela", body: "Ahoj" }, "frantisek", "Partner")).toThrow();
});
test("private and unrevealed items never generate push content for the partner", () => {
  expect(() => recordPushContent("wishes", { author: "frantisek", visibility: "private", title: "Secret" }, "frantisek", "Partner")).toThrow();
  expect(() => recordPushContent("plans", { author: "frantisek", visibility: "later", reveal_at: "2099-01-01T00:00:00Z" }, "frantisek", "Partner")).toThrow();
});
test("a partner can notify the author about claiming their saved promise", () => {
  expect(recordPushContent("promises", { author: "michaela", status: "claimed", title: "Večeře" }, "frantisek", "Partner").body).toBe("Večeře");
});
test("dice notifications use only actual choices from defaults or saved custom lists", () => {
  expect(verifiedDiceValues("touch", ["Polib", "krk", "pomalu"], [])).toBe(true);
  expect(verifiedDiceValues("touch", ["arbitrary text", "krk", "pomalu"], [])).toBe(false);
  const rows = [{ key: "custom_1", items: ["Procházka"], position: 0, hidden: false }, { key: "custom_2", items: ["Večer"], position: 1, hidden: false }];
  expect(verifiedDiceValues("custom", ["Procházka", "Večer"], rows)).toBe(true);
  expect(verifiedDiceValues("custom", ["Večer", "Procházka"], rows)).toBe(false);
});