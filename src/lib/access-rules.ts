/** What the phone may show, given the latest answer to "is this account still a member?". */
export type AccessDecision = "allow" | "wait" | "revoked";

/**
 * Private data is shown only to a confirmed member. While the check is running online we wait;
 * when it cannot run (offline, backend unreachable) saved data stays usable; a confirmed "no" revokes.
 */
export function accessDecision(state: { member: boolean | undefined; failed: boolean; paused: boolean }): AccessDecision {
  if (state.member === false) return "revoked";
  if (state.member === true) return "allow";
  return state.failed || state.paused ? "allow" : "wait";
}

/** Query keys that must survive when private data is forgotten. */
export const MEMBERSHIP_KEY = "membership";
