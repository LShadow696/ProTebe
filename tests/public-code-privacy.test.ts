import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const TEXT = /\.(ts|tsx|js|jsx|mjs|css|html|json|txt|xml|svg|webmanifest|md)$/;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return TEXT.test(name) ? [path] : [];
  });
}

/** Everything under src/ and public/ can end up in code that anyone can download. */
const shipped = [...files(join(ROOT, "src")), ...files(join(ROOT, "public"))]
  .filter((path) => !path.endsWith("routeTree.gen.ts"))
  .map((path) => ({ path: path.slice(ROOT.length + 1), text: readFileSync(path, "utf8") }));

describe("personal details stay out of public app code", () => {
  test("no social profile address with a real handle is written in the code", () => {
    const hits = shipped.flatMap(({ path, text }) =>
      [...text.matchAll(/(?:facebook|instagram|fb)\.com\/([A-Za-z0-9_.-]+)/gi)]
        .filter((match) => (match[1] ?? "").replace(/[.\-_]/g, "").length > 0)
        .map((match) => `${path}: ${match[0]}`));
    expect(hits).toEqual([]);
  });
  test("no full name, nickname or social link is filled in as a built-in value", () => {
    const hits = shipped.flatMap(({ path, text }) =>
      [...text.matchAll(/\b(fullName|nickname|facebookUrl|instagramUrl)\s*:\s*["'`]([^"'`]+)["'`]/g)]
        .map((match) => `${path}: ${match[1]}`));
    expect(hits).toEqual([]);
  });
});
