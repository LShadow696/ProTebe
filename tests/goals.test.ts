import { expect, test } from "bun:test";
import { stepGoal } from "../src/lib/together-rules";

test("goal progress stays within 0 and target", () => {
  expect(stepGoal({ progress: 0, target: 3 }, -1).progress).toBe(0);
  expect(stepGoal({ progress: 3, target: 3 }, 1).progress).toBe(3);
});
test("goal is done only when target is reached", () => {
  expect(stepGoal({ progress: 1, target: 3 }, 1, "T").done_at).toBeNull();
  expect(stepGoal({ progress: 2, target: 3 }, 1, "T").done_at).toBe("T");
  expect(stepGoal({ progress: 3, target: 3 }, -1, "T").done_at).toBeNull();
});
