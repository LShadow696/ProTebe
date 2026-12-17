import { expect, test } from "bun:test";
import { shouldFollowChat } from "../src/lib/chat-scroll";

test("incoming messages do not interrupt reading older messages", () => {
  expect(shouldFollowChat({ initial: false, nearBottom: false, ownMessage: false })).toBe(false);
});
test("chat follows own messages, first opening and readers at the bottom", () => {
  expect(shouldFollowChat({ initial: false, nearBottom: false, ownMessage: true })).toBe(true);
  expect(shouldFollowChat({ initial: true, nearBottom: false, ownMessage: false })).toBe(true);
  expect(shouldFollowChat({ initial: false, nearBottom: true, ownMessage: false })).toBe(true);
});