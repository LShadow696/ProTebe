import { createServerFn } from "@tanstack/react-start";

// The GA measurement ID is public by design; it is stored as a project secret,
// so the browser fetches it through this server function.
export const getGaMeasurementId = createServerFn({ method: "GET" }).handler(() => {
  const id = (process.env["GOOGLE_ANALYTICS_MEASUREMENT_ID"] ?? "").trim();
  return /^G-[A-Z0-9]+$/i.test(id) ? id : null;
});
