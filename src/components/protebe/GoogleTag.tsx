import { useEffect } from "react";
import { getGaMeasurementId } from "@/lib/analytics.functions";

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/** Loads the Google tag once after hydration. Fails silently so the app is never affected. */
export function GoogleTag() {
  useEffect(() => {
    if (window.gtag) return;
    let cancelled = false;
    getGaMeasurementId()
      .then((id) => {
        if (cancelled || !id || window.gtag) return;
        const script = document.createElement("script");
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
        document.head.appendChild(script);
        window.dataLayer = window.dataLayer || [];
        window.gtag = function gtag() {
          // eslint-disable-next-line prefer-rest-params -- gtag.js needs the Arguments object
          window.dataLayer.push(arguments);
        };
        window.gtag("js", new Date());
        window.gtag("config", id);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}
