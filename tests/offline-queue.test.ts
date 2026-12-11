import { describe, expect, test } from "bun:test";
import { isRetryableWriteError, offlineRow, orderedOperations, OFFLINE_MUTATION_NETWORK_MODE } from "../src/lib/offline-rules";

describe("offline queue", () => {
  test("mutations reach saveOrQueue even when the phone is offline", () => {
    expect(OFFLINE_MUTATION_NETWORK_MODE).toBe("always");
  });

  test("network failures are replayed after reconnect", () => {
    expect(isRetryableWriteError(new TypeError("Failed to fetch"))).toBe(true);
    expect(isRetryableWriteError({ status: 503 })).toBe(true);
    expect(isRetryableWriteError({ status: 429 })).toBe(true);
  });

  test("permission and validation errors are not mistaken for offline", () => {
    expect(isRetryableWriteError({ status: 403, message: "row-level security" })).toBe(false);
    expect(isRetryableWriteError({ code: "23514", message: "check constraint" })).toBe(false);
  });

  test("operations replay in their original order", () => {
    const result = orderedOperations([
      { id: "b", createdAt: 20 },
      { id: "a", createdAt: 10 },
    ]);
    expect(result.map((operation) => operation.id)).toEqual(["a", "b"]);
  });

  test("offline promise has all fields needed by the existing screen", () => {
    const row = offlineRow("promises", { title: "Snídaně", author: "frantisek" }, "local-id", "2026-12-11T06:00:00Z");
    expect(row).toMatchObject({ id: "local-id", status: "open", claimed_at: null, done_at: null, title: "Snídaně" });
  });
});
