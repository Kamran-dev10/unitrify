"use client";

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="h-12 rounded-control bg-accent px-6 font-medium text-white transition-colors hover:bg-accent-hover"
    >
      Print / Save as PDF
    </button>
  );
}
