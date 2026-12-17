import { expect, test } from "bun:test";
import { COLOR_SCHEMES, parseScheme, resolveTheme } from "../src/lib/color-schemes";

test("the six colour schemes are offered and unknown saved values fall back to Ambient", () => {
  expect(COLOR_SCHEMES.map((scheme) => scheme.id).sort()).toEqual(["ambient", "dark", "dominant", "easy", "love", "submissive"]);
  expect(parseScheme("love")).toBe("love");
  expect(parseScheme("neon")).toBe("ambient");
  expect(parseScheme(null)).toBe("ambient");
});

test("Dark, Submissive and Dominant stay dark whatever the appearance switch says", () => {
  expect(resolveTheme("light", "dark", false)).toBe("dark");
  expect(resolveTheme("system", "submissive", false)).toBe("dark");
  expect(resolveTheme("light", "dominant", false)).toBe("dark");
});

test("other schemes follow the appearance switch and the system setting", () => {
  expect(resolveTheme("light", "love", true)).toBe("light");
  expect(resolveTheme("dark", "easy", false)).toBe("dark");
  expect(resolveTheme("system", "ambient", true)).toBe("dark");
  expect(resolveTheme("system", "ambient", false)).toBe("light");
});
