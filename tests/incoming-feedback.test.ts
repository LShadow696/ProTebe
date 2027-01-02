import { describe, expect, test } from "bun:test";
import { newIncomingItems } from "../src/lib/incoming-feedback";
describe("incoming feedback", () => {
  const message = { id: "first", author: "michaela" };
  test("initial history does not notify", () => {
    expect(newIncomingItems([message], null, "frantisek").incoming).toEqual([]);
  });
  test("the first action after an empty history notifies", () => {
    const initial = newIncomingItems([], null, "frantisek");
    expect(newIncomingItems([message], initial.seen, "frantisek").incoming).toEqual([message]);
  });
  test("refetches and own or optimistic actions do not notify", () => {
    const initial = newIncomingItems([message], null, "frantisek");
    expect(newIncomingItems([message, { id: "own", author: "frantisek" }, { id: "temp-1", author: "michaela" }], initial.seen, "frantisek").incoming).toEqual([]);
  });
  test("two distinct actions both notify", () => {
    const first = newIncomingItems([message], new Set(), "frantisek");
    const second = { ...message, id: "second" };
    expect(newIncomingItems([message, second], first.seen, "frantisek").incoming).toEqual([second]);
  });
});