// The small ticket next to the name of the site, in its accent colour.
export function TicketMark({ className }: { className?: string }) {
  return (
    <svg viewBox="2 7 28 18" aria-hidden="true" className={className}>
      <path
        className="fill-accent"
        d="M4 7h24a2 2 0 0 1 2 2v4a3 3 0 0 0 0 6v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-4a3 3 0 0 0 0-6V9a2 2 0 0 1 2-2Z"
      />
      <path className="stroke-accent-ink" strokeWidth="2" strokeDasharray="2.4 2.4" d="M21 8v17" />
    </svg>
  );
}
