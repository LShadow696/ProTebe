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

import { goalActions, goalPatch } from "../src/lib/together-rules";

test("a reported step counts only after the other partner confirms it", () => {
  const goal = { progress: 1, target: 3, pending_by: null };
  expect(goalActions(goal, "frantisek")).toEqual(["report"]);
  expect(goalPatch(goal, "frantisek", "report")).toEqual({ pending_by: "frantisek" });
  expect(goalPatch(goal, "frantisek", "confirm")).toBeNull();
  const reported = { ...goal, pending_by: "frantisek" as const };
  expect(goalActions(reported, "frantisek")).toEqual(["withdraw"]);
  expect(goalPatch(reported, "frantisek", "confirm")).toBeNull();
  expect(goalActions(reported, "michaela")).toEqual(["confirm", "decline"]);
  expect(goalPatch(reported, "michaela", "confirm", "T")).toEqual({ progress: 2, done_at: null, pending_by: null });
  expect(goalPatch(reported, "michaela", "decline")).toEqual({ pending_by: null });
});

test("a finished goal accepts no further steps", () => {
  expect(goalActions({ progress: 3, target: 3, pending_by: null }, "michaela")).toEqual([]);
});
