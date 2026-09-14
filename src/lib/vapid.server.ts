/** Reads and normalises the VAPID signing credentials. */
export interface VapidCredentials {
  subject: string;
  publicKey: string;
  privateKey: string;
}

/**
 * Push services reject the VAPID JWT (403 BadJwtToken) when `sub` is not a bare
 * `mailto:` / `https:` URL. Stored values sometimes carry spaces or angle
 * brackets (e.g. `mailto: <me@example.com>`), so normalise defensively.
 */
export function normaliseVapidSubject(raw: string): string {
  const cleaned = raw.trim().replace(/[<>]/g, "").replace(/\s+/g, "");
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  const email = cleaned.replace(/^mailto:/i, "");
  return email ? `mailto:${email}` : "";
}

export function getVapidCredentials(): VapidCredentials | null {
  const subject = normaliseVapidSubject(process.env["VAPID_SUBJECT"] ?? "");
  const publicKey = (process.env["VAPID_PUBLIC_KEY"] ?? "").trim();
  const privateKey = (process.env["VAPID_PRIVATE_KEY"] ?? "").trim();
  if (!subject || !publicKey || !privateKey) return null;
  return { subject, publicKey, privateKey };
}
