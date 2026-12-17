import { expect, test } from "bun:test";
import { cleanTask, taskActions, taskPatch, taskUnlock } from "../src/lib/task-rules";
import { recordPushContent } from "../src/lib/push-request";
import { categoryFromTag } from "../src/lib/together-rules";

test("only Dominant and Submissive unlock the task corner", () => {
  expect(taskUnlock("dominant")).toBe("assign");
  expect(taskUnlock("submissive")).toBe("receive");
  for (const scheme of ["ambient", "love", "easy", "dark"] as const) expect(taskUnlock(scheme)).toBeNull();
});

test("the partner a task is for accepts or declines it, then reports it done", () => {
  const offered = { author: "frantisek", status: "offered" };
  expect(taskActions(offered, "michaela")).toEqual(["accept", "decline"]);
  expect(taskPatch(offered, "michaela", "accept")).toEqual({ status: "accepted" });
  expect(taskPatch(offered, "michaela", "decline")).toEqual({ status: "declined" });
  expect(taskPatch(offered, "michaela", "complete")).toBeNull();
  const accepted = { author: "frantisek", status: "accepted" };
  expect(taskPatch(accepted, "michaela", "complete")).toEqual({ status: "done" });
});

test("a task can still be declined after it was accepted", () => {
  expect(taskPatch({ author: "frantisek", status: "accepted" }, "michaela", "decline")).toEqual({ status: "declined" });
});

test("whoever gave the task cannot answer it, and finished tasks stay finished", () => {
  expect(taskActions({ author: "frantisek", status: "offered" }, "frantisek")).toEqual([]);
  expect(taskPatch({ author: "frantisek", status: "accepted" }, "frantisek", "complete")).toBeNull();
  expect(taskActions({ author: "frantisek", status: "done" }, "michaela")).toEqual([]);
  expect(taskActions({ author: "frantisek", status: "declined" }, "michaela")).toEqual([]);
});

test("a task needs a title within the limits", () => {
  expect(cleanTask("  Uvař večeři  ", " ")).toEqual({ title: "Uvař večeři", note: null });
  expect(cleanTask("   ", "x")).toBeNull();
  expect(cleanTask("a".repeat(201), "")).toBeNull();
  expect(cleanTask("a", "b".repeat(1001))).toBeNull();
});

test("task notifications go to the other partner only for real task changes", () => {
  const task = { author: "frantisek" as const, title: "Uvař večeři", status: "offered" };
  expect(recordPushContent("partner_tasks", task, "frantisek", "F").tag).toBe("task");
  expect(() => recordPushContent("partner_tasks", task, "michaela", "M")).toThrow();
  expect(recordPushContent("partner_tasks", { ...task, status: "done" }, "michaela", "M").title).toContain("splnil");
  expect(categoryFromTag("task")).toBe("wishes");
});
