import { expect, test } from "bun:test";
import { DEFAULT_HOME_LAYOUT, moveSection, normalizeLayout, toggleSection, visibleSections } from "../src/lib/home-layout";

test("hiding a section never deletes it and it can come back", () => {
  const hidden = toggleSection(DEFAULT_HOME_LAYOUT, "mood", false);
  expect(visibleSections(hidden)).not.toContain("mood");
  expect(hidden.order).toContain("mood");
  expect(visibleSections(toggleSection(hidden, "mood", true))).toContain("mood");
});
test("moving swaps neighbours and stops at the edges", () => {
  expect(moveSection(DEFAULT_HOME_LAYOUT, "thinking", -1).order.slice(0, 2)).toEqual(["thinking", "live"]);
  expect(moveSection(DEFAULT_HOME_LAYOUT, "live", -1)).toBe(DEFAULT_HOME_LAYOUT);
});
test("broken or old saved layouts keep every section", () => {
  expect(normalizeLayout({ order: ["kiss", "bogus", "kiss"] }).order).toEqual(["kiss", "live", "thinking", "memories", "mood", "question"]);
  expect(normalizeLayout("x")).toEqual(DEFAULT_HOME_LAYOUT);
});
