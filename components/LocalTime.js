"use client";

import { useSyncExternalStore } from "react";
import { formatUpdated } from "@/lib/currency";

const never = () => () => {};

// The rates' time in the visitor's own time zone. The server HTML has it in UTC
// (same length), and the browser swaps the text once the page has loaded.
export default function LocalTime({ utc }) {
  const text = useSyncExternalStore(
    never,
    () => formatUpdated(utc, Intl.DateTimeFormat().resolvedOptions().timeZone),
    () => formatUpdated(utc)
  );
  return (
    <time dateTime={new Date(utc).toISOString()} className="whitespace-nowrap">
      {text}
    </time>
  );
}
