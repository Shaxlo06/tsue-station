/** The rocket of the TSUE STATION logo in small, flying along +x. The homepage has it in three dimensions (world/aircraft.ts). */
export function RocketGlyph({ className }: { className?: string }) {
  return (
    <g className={className}>
      <path d="M-36 0 -20 -2.2V2.2Z" fill="#83c9f4" />
      <path d="M-20 0H-4V-3.6L-12 -9.5H-22C-18 -7.5 -16.5 -5 -16.5 -3.2ZM-20 0H-4V3.6L-12 9.5H-22C-18 7.5 -16.5 5 -16.5 3.2Z" fill="#2589ff" />
      <path d="M-19 -3.1 10 -4.3C16 -4.2 21 -2.2 25 0 21 2.2 16 4.2 10 4.3L-19 3.1Z" fill="#fff" />
      <path d="M18 -2.9C21 -2 23 -1 25 0 23 1 21 2 18 2.9Z" fill="#2589ff" />
      <path d="M9 -4.3V4.3" stroke="#8b8782" strokeWidth="1.6" />
    </g>
  );
}
