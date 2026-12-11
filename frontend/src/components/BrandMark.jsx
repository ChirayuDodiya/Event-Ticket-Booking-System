/**
 * StagePass notched ticket-stub brand mark.
 */
export default function BrandMark({ compact = false }) {
  const sizeClass = compact ? 'h-7 w-7' : 'h-8 w-8';

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`inline-flex ${sizeClass} items-center justify-center rounded-lg bg-accent text-accent-fg shadow-xs`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
          <path
            d="M4 8.5A2.5 2.5 0 0 1 6.5 6h11A2.5 2.5 0 0 1 20 8.5v1.2a2.3 2.3 0 0 0 0 4.6v1.2a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 15.5v-1.2a2.3 2.3 0 0 0 0-4.6V8.5Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M10 6.5v11"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeDasharray="2 2"
          />
        </svg>
      </span>
      <span
        className={`font-display font-semibold tracking-tight text-ink ${
          compact ? 'text-base' : 'text-lg'
        }`}
      >
        StagePass
      </span>
    </span>
  );
}
