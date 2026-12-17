import { describe, expect, mock, test } from "bun:test";

type QueryOptions = {
  queryFn: () => Promise<unknown>;
  staleTime?: number;
  refetchInterval?: number;
  refetchOnWindowFocus?: string;
};
const orders: Array<{ column: string; ascending: boolean }> = [];
const pages: Array<[number, number]> = [];
let rows: Array<{ id: string; created_at: string }> = [];
const query = {
  select: () => query,
  order: (column: string, options: { ascending: boolean }) => {
    orders.push({ column, ascending: options.ascending });
    return query;
  },
  range: (from: number, to: number) => {
    pages.push([from, to]);
    return Promise.resolve({ data: rows.slice(from, to + 1), error: null });
  },
};
mock.module("@tanstack/react-query", () => ({
  useQuery: (options: QueryOptions) => options,
  useQueryClient: () => ({}),
  useMutation: () => ({}),
}));
const downloads: string[] = [];
let signedLinkRequests = 0;
const bucket = {
  download: (path: string) => {
    downloads.push(path);
    return Promise.resolve({ data: new Blob(["x"]), error: null });
  },
  createSignedUrls: () => { signedLinkRequests += 1; return Promise.resolve({ data: [], error: null }); },
  createSignedUrl: () => { signedLinkRequests += 1; return Promise.resolve({ data: null, error: null }); },
};
mock.module("@/integrations/supabase/client", () => ({
  supabase: { from: () => query, storage: { from: () => bucket } },
}));
const { useMessages, useSignedUrls } = await import("../src/lib/couple");

describe("shared data reliability", () => {
  test("chat requests newest messages and displays them chronologically", async () => {
    orders.length = 0; pages.length = 0;
    rows = [{ id: "new", created_at: "2026-12-11" }, { id: "old", created_at: "2026-12-10" }];
    const options = useMessages(true) as unknown as QueryOptions;
    expect(await options.queryFn()).toEqual([rows[1], rows[0]]);
    expect(orders).toEqual([{ column: "created_at", ascending: false }, { column: "id", ascending: false }]);
    expect(pages).toEqual([[0, 999]]);
  });
  test("chat fetches a second page instead of silently stopping at the API limit", async () => {
    pages.length = 0;
    rows = Array.from({ length: 1100 }, (_, i) => ({ id: String(1100 - i), created_at: "2026-12-11" }));
    const options = useMessages(true) as unknown as QueryOptions;
    const result = await options.queryFn() as Array<{ id: string }>;
    expect(result.length).toBe(1100);
    expect(result[0]?.id).toBe("1");
    expect(result.at(-1)?.id).toBe("1100");
    expect(pages).toEqual([[0, 999], [1000, 1999]]);
  });
  test("photos keep refreshing regularly and after focus", () => {
    const options = useSignedUrls(["photo.jpg"]) as unknown as QueryOptions;
    expect(options.refetchInterval).toBe(240000);
    expect(options.refetchOnWindowFocus).toBe("always");
  });
  test("photos load through the signed-in session and never as shareable links", async () => {
    downloads.length = 0; signedLinkRequests = 0;
    const options = useSignedUrls(["a.jpg", "b.jpg"]) as unknown as QueryOptions;
    const urls = await options.queryFn() as Record<string, string>;
    expect(downloads.sort()).toEqual(["a.jpg", "b.jpg"]);
    expect(signedLinkRequests).toBe(0);
    expect(urls["a.jpg"]?.startsWith("blob:")).toBe(true);
    expect(urls["b.jpg"]?.startsWith("blob:")).toBe(true);
    await (useSignedUrls(["a.jpg"]) as unknown as QueryOptions).queryFn();
    expect(downloads.length).toBe(2);
  });
});