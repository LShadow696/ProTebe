import { createFileRoute } from "@tanstack/react-router";

/** Public VAPID key used by the browser to subscribe for push notifications. */
export const Route = createFileRoute("/api/public/vapid-key")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const key = process.env["VAPID_PUBLIC_KEY"] ?? "";
        return Response.json(
          { key },
          { headers: { "cache-control": "public, max-age=300" } },
        );
      },
    },
  },
});
