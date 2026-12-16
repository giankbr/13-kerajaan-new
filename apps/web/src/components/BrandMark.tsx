/** Dwipantara mark: a sail over three islands, inside a sun ring */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" fill="none">
      <circle cx="32" cy="32" r="29" stroke="currentColor" strokeWidth="2.5" opacity="0.55" />
      <path d="M33 10 L33 40 L16 40 Z" fill="currentColor" />
      <path d="M36 16 L36 40 L48 40 Z" fill="currentColor" opacity="0.7" />
      <path d="M12 44 H52 L47 49 H17 Z" fill="currentColor" />
      <path d="M10 54 Q18 50 26 54 T42 54 T56 54" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
