import { useId } from 'react';

/**
 * 6px repeating SVG pattern of tiny zari & bhagwa diamonds on --morpankhi-khol.
 * Used ONLY on top of MetroWindow frame, top of "Then" card, and under the opening station board.
 */
export function PaithaniBorder({ className = '' }: { className?: string }) {
  const pid = useId().replace(/:/g, '');
  return (
    <svg
      className={`block h-[6px] w-full ${className}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <pattern id={`paithani-${pid}`} width="16" height="6" patternUnits="userSpaceOnUse">
          <rect width="16" height="6" fill="#FAF0DF" />
          <polygon points="4,0 7,3 4,6 1,3" fill="#E8731A" />
          <polygon points="12,1 14,3 12,5 10,3" fill="#123A3D" />
        </pattern>
      </defs>
      <rect width="100%" height="6" fill={`url(#paithani-${pid})`} />
    </svg>
  );
}

/**
 * Custom PETH emblem: Peshwai arch in bright Puneri orange & white with subtle morpankhi track bar.
 */
export function PeshwaiArchEmblem({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <path
        d="M5 27V15C5 11.5 7 9 9.5 8.5C11 6.5 13.5 5 16 4C18.5 5 21 6.5 22.5 8.5C25 9 27 11.5 27 15V27H5Z"
        fill="#FFF8F1"
        stroke="#E8731A"
        strokeWidth="2.2"
      />
      <line x1="8" y1="20" x2="24" y2="20" stroke="#123A3D" strokeWidth="2.4" />
    </svg>
  );
}

/**
 * Swallow-tailed saffron (bhagwa) jaripatka pennant for the next stop on RouteStrip.
 */
export function JaripatkaPennant({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 22 18" className={`h-[18px] w-[22px] ${className}`} aria-hidden="true">
      <line x1="2" y1="1" x2="2" y2="17" stroke="#211A16" strokeWidth="2" />
      <g className="pennant-flutter">
        <polygon points="3,1 21,3.5 16,6.5 21,9.5 3,12" fill="#E8731A" />
      </g>
    </svg>
  );
}
