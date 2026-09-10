import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listMessages from "./tools/list-messages";
import sendMessage from "./tools/send-message";
import listMoments from "./tools/list-moments";
import listEvents from "./tools/list-events";
import createEvent from "./tools/create-event";
import listWishes from "./tools/list-wishes";
import createWish from "./tools/create-wish";
import relationshipSummary from "./tools/relationship-summary";

// The OAuth issuer must be the direct Supabase host; the project ref is the
// only value that survives publish unchanged and is inlined at build time.
const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "remix-of-forever-yours",
  title: "Remix of Forever Yours",
  version: "0.1.0",
  instructions:
    "Tools for the private couple app 'Pro Tebe'. Read and write the couple's shared messages, photo moments (metadata only), calendar plans and wishlist, and get a relationship overview. Every write needs the partner name (frantisek or michaela). All data is private to the signed-in couple account.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [
    relationshipSummary,
    listMessages,
    sendMessage,
    listMoments,
    listEvents,
    createEvent,
    listWishes,
    createWish,
  ],
});
