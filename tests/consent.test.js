import { describe, it, expect } from "vitest";
import { CONSENT_DEFAULT, consentUpdate, gaAllowed } from "../lib/consent.js";
import { SECURITY_HEADERS } from "../next.config.mjs";

describe("Google Analytics consent", () => {
  it("loads only with an ID and only on the real domain", () => {
    expect(gaAllowed("G-TEST", "https://unitrify.com", "unitrify.com")).toBe(true);
    expect(gaAllowed("", "https://unitrify.com", "unitrify.com")).toBe(false);
    expect(gaAllowed("G-TEST", "https://unitrify.com", "unitrify.vercel.app")).toBe(false);
    expect(gaAllowed("G-TEST", "https://unitrify.com", "localhost")).toBe(false);
    expect(gaAllowed("G-TEST", "", "localhost")).toBe(false);
    expect(gaAllowed("G-TEST", "not a url", "unitrify.com")).toBe(false);
  });

  it("Consent Mode v2 defaults are all denied; a choice only changes analytics_storage", () => {
    expect(CONSENT_DEFAULT).toEqual({
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    expect(consentUpdate("granted")).toEqual({ analytics_storage: "granted" });
    expect(consentUpdate("denied")).toEqual({ analytics_storage: "denied" });
  });

  it("CSP allows exactly the Google Analytics hosts it needs", () => {
    const csp = SECURITY_HEADERS.find((h) => h.key === "Content-Security-Policy").value;
    const dir = (name) => csp.split("; ").find((d) => d.startsWith(`${name} `));
    expect(dir("script-src")).toContain("https://www.googletagmanager.com");
    for (const h of ["https://*.google-analytics.com", "https://*.analytics.google.com", "https://*.googletagmanager.com"]) {
      expect(dir("connect-src")).toContain(h);
    }
    for (const h of ["https://*.google-analytics.com", "https://*.googletagmanager.com"]) expect(dir("img-src")).toContain(h);
    expect(dir("script-src")).not.toContain("google-analytics");
    expect(dir("default-src")).toBe("default-src 'self'");
  });
});
