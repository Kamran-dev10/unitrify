// Cookie consent for Google Analytics (Consent Mode v2). Client-safe, no imports.
// The choice is kept in localStorage: "granted" or "denied". No choice yet = null.

export const CONSENT_KEY = "unitrify-consent";
// Fired by the footer "Cookie settings" button to show the banner again.
export const OPEN_EVENT = "unitrify:cookie-settings";

// Everything starts denied; only analytics_storage can be granted (there are no ads).
export const CONSENT_DEFAULT = {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
};

/** GA runs only with an ID, and only on the real domain (never previews or localhost). */
export function gaAllowed(gaId, siteUrl, hostname) {
  if (!gaId || !siteUrl || !hostname) return false;
  try {
    return new URL(siteUrl).hostname === hostname;
  } catch {
    return false;
  }
}

export function readConsent() {
  try {
    const v = window.localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

export function saveConsent(value) {
  try {
    window.localStorage.setItem(CONSENT_KEY, value);
  } catch {
    // Storage blocked: the choice holds for this page view only.
  }
}

/** The consent "update" for a choice: only analytics_storage changes. */
export function consentUpdate(value) {
  return { analytics_storage: value === "granted" ? "granted" : "denied" };
}

// gtag() pushes the arguments object itself, as gtag.js expects.
export function gtag() {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(arguments);
}

/** Remove Google Analytics cookies (_ga, _ga_<ID>) after a "Reject". */
export function clearGaCookies() {
  const host = window.location.hostname;
  const domains = ["", host, `.${host}`, `.${host.split(".").slice(-2).join(".")}`];
  for (const c of document.cookie.split(";")) {
    const name = c.split("=")[0].trim();
    if (!/^_ga(_|$)/.test(name)) continue;
    for (const d of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ""}`;
    }
  }
}
