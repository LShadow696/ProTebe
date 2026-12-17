import { expect, test } from "bun:test";
import { accessDecision } from "../src/lib/access-rules";

test("a removed member loses access even with saved data on the phone", () => {
  expect(accessDecision({ member: false, failed: false, paused: false })).toBe("revoked");
  expect(accessDecision({ member: false, failed: true, paused: true })).toBe("revoked");
});

test("private data waits for the membership check while online", () => {
  expect(accessDecision({ member: undefined, failed: false, paused: false })).toBe("wait");
});

test("confirmed members and offline phones keep working", () => {
  expect(accessDecision({ member: true, failed: false, paused: false })).toBe("allow");
  expect(accessDecision({ member: true, failed: true, paused: false })).toBe("allow");
  expect(accessDecision({ member: undefined, failed: false, paused: true })).toBe("allow");
  expect(accessDecision({ member: undefined, failed: true, paused: false })).toBe("allow");
});
