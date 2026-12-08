"use client";

// Google Analytics 4 in basic consent mode, plus the cookie banner.
// Rendered by the root layout only when NEXT_PUBLIC_GA_ID is set, and it does
// nothing unless the page is on the real domain (gaAllowed). Nothing is loaded
// from Google until the visitor clicks "Accept": no gtag.js, no pings. With a
// stored "Accept", gtag.js loads after the first interaction or once the page
// has been idle for a while, so it never competes with the first paint.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { GoogleAnalytics } from "@next/third-parties/google";
import {
  CONSENT_DEFAULT,
  OPEN_EVENT,
  clearGaCookies,
  consentUpdate,
  gaAllowed,
  gtag,
  readConsent,
  saveConsent,
} from "@/lib/consent";

const INTERACTIONS = ["pointerdown", "keydown", "scroll", "touchstart"];
const IDLE_DELAY_MS = 4000; // after the load event, then wait for an idle moment

export default function CookieConsent({ gaId, siteUrl }) {
  const [enabled, setEnabled] = useState(false);
  const [granted, setGranted] = useState(false);
  const [open, setOpen] = useState(false);
  const [loadGa, setLoadGa] = useState(false);
  const firstButton = useRef(null);
  const focusOnOpen = useRef(false);

  // Consent defaults and the stored choice go into the dataLayer first (no network),
  // so gtag.js, if it ever loads, starts with them.
  useEffect(() => {
    if (!gaAllowed(gaId, siteUrl, window.location.hostname)) return;
    gtag("consent", "default", CONSENT_DEFAULT);
    const choice = readConsent();
    if (choice === "granted") gtag("consent", "update", consentUpdate(choice));
    /* eslint-disable react-hooks/set-state-in-effect -- one-time read of host and localStorage after hydration */
    setEnabled(true);
    setGranted(choice === "granted");
    setOpen(choice === null);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [gaId, siteUrl]);

  // A stored "Accept": load gtag.js after the first interaction or when idle.
  useEffect(() => {
    if (!enabled || !granted || loadGa) return;
    let done = false;
    let timer;
    let idle;
    const start = () => {
      if (done) return;
      done = true;
      cleanup();
      setLoadGa(true);
    };
    const afterLoad = () => {
      timer = window.setTimeout(() => {
        if ("requestIdleCallback" in window) idle = window.requestIdleCallback(start, { timeout: 2000 });
        else start();
      }, IDLE_DELAY_MS);
    };
    function cleanup() {
      for (const e of INTERACTIONS) window.removeEventListener(e, start);
      window.removeEventListener("load", afterLoad);
      window.clearTimeout(timer);
      if (idle && "cancelIdleCallback" in window) window.cancelIdleCallback(idle);
    }
    for (const e of INTERACTIONS) window.addEventListener(e, start, { once: true, passive: true });
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });
    return cleanup;
  }, [enabled, granted, loadGa]);

  // The footer "Cookie settings" button reopens the banner.
  useEffect(() => {
    const reopen = () => {
      focusOnOpen.current = true;
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, reopen);
    return () => window.removeEventListener(OPEN_EVENT, reopen);
  }, []);

  useEffect(() => {
    if (open && focusOnOpen.current) {
      focusOnOpen.current = false;
      firstButton.current?.focus();
    }
  }, [open]);

  const choose = (value) => {
    saveConsent(value);
    setOpen(false);
    if (!enabled) return;
    const accept = value === "granted";
    // GA's own switch: if gtag.js already loaded on this page, a "Reject" stops every further hit.
    window[`ga-disable-${gaId}`] = !accept;
    gtag("consent", "update", consentUpdate(value));
    setGranted(accept);
    if (accept) setLoadGa(true); // the click is the interaction: load now
    else clearGaCookies();
  };

  return (
    <>
      {/* loadGa only turns true after "Accept"; once loaded it stays (ga-disable stops hits after a Reject). */}
      {enabled && loadGa && <GoogleAnalytics gaId={gaId} />}
      {open && (
        <section
          aria-label="Cookie consent"
          data-cookie-banner
          className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-3xl px-4 pb-4"
        >
          <div className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink">
              We would like to use Google Analytics cookies to see how the site is used. They are only set if you
              accept.{" "}
              <Link href="/privacy-policy" className="text-accent underline">
                Privacy Policy
              </Link>
            </p>
            <div className="flex shrink-0 gap-2">
              <button
                ref={firstButton}
                type="button"
                onClick={() => choose("denied")}
                className="min-h-11 flex-1 rounded-control border border-field bg-surface px-4 text-sm font-medium text-ink transition-colors duration-150 hover:bg-subtle sm:flex-none"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => choose("granted")}
                className="min-h-11 flex-1 rounded-control border border-accent bg-accent px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-accent-hover sm:flex-none"
              >
                Accept
              </button>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

/** Footer button that shows the banner again. */
export function CookieSettingsButton({ className }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))} className={className}>
      Cookie settings
    </button>
  );
}
