/** What the phone may show, given the latest answer to "is this account still a member?". */
export type AccessDecision = "allow" | "wait" | "unconfirmed" | "revoked";

/**
 * Private data is shown only after the backend confirmed membership since the app was opened.
 * While the check runs we wait; when it cannot run (offline, backend unreachable) saved data stays
 * hidden, not deleted, until a check succeeds; a confirmed "no" revokes.
 */
export function accessDecision(state: { member: boolean | undefined; failed: boolean; paused: boolean }): AccessDecision {
  if (state.member === false) return "revoked";
  if (state.member === true) return "allow";
  return state.failed || state.paused ? "unconfirmed" : "wait";
}

/** Query keys that must survive when private data is forgotten. */
export const MEMBERSHIP_KEY = "membership";
