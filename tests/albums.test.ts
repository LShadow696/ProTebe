import { expect, test } from "bun:test";
import { albumTitle, photosInAlbum } from "../src/lib/album-rules";

test("album names cannot be empty or exceed 60 characters", () => {
  expect(() => albumTitle("   ")).toThrow();
  expect(() => albumTitle("a".repeat(61))).toThrow();
  expect(albumTitle("  Naše léto  ")).toBe("Naše léto");
  expect(albumTitle("a".repeat(60))).toHaveLength(60);
});

const photos = [
  { id: "1", album_id: "summer", favorite: true },
  { id: "2", album_id: "trip", favorite: false },
  { id: "3", album_id: null, favorite: true },
];
test("all photos remain visible outside album filters", () => {
  expect(photosInAlbum(photos, "")).toEqual(photos);
});
test("album and favorites filters combine without modifying photos", () => {
  expect(photosInAlbum(photos, "summer", true).map(p => p.id)).toEqual(["1"]);
  expect(photosInAlbum(photos, "trip", true)).toEqual([]);
  expect(photos).toHaveLength(3);
});
test("unfiled photos include older moments without an album field", () => {
  expect(photosInAlbum([...photos, { id: "4", favorite: false }], "unfiled").map(p => p.id)).toEqual(["3", "4"]);
});