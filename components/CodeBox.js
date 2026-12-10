import CopyButton from "@/components/CopyButton";

// HTML for people to copy into their own website, with a copy button.
// label: what is copied, for screen readers ("CM to Inches widget code").
export default function CodeBox({ code, label }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <pre className="min-w-0 flex-1 whitespace-pre-wrap break-all rounded-control border border-line bg-page px-4 py-3 text-xs leading-relaxed">
        <code>{code}</code>
      </pre>
      <CopyButton text={code} label={label} />
    </div>
  );
}
