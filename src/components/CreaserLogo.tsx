import React from 'react';

interface CreaserLogoProps {
  className?: string;
  decorative?: boolean;
  label?: string;
}

/**
 * Exact vector mark tracing the Creaser dashed chevron crease logo.
 * Uses currentColor with a transparent/soft-tinted interior and crisp dashed stroke
 * so it remains sharply visible in both light and dark modes at every size.
 */
export const CreaserLogo: React.FC<CreaserLogoProps> = ({
  className = 'w-7 h-7',
  decorative = false,
  label = 'Creaser',
}) => {
  return (
    <svg
      viewBox="-36 -36 734 940"
      fill="none"
      className={className}
      preserveAspectRatio="xMidYMid meet"
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? true : undefined}
    >
      <polygon
        points="352,0 660,0 660,133 158,438 660,739 660,868 352,868 0,438"
        fill="currentColor"
        fillOpacity="0.10"
        stroke="currentColor"
        strokeWidth="44"
        strokeDasharray="108 62"
        strokeLinejoin="miter"
        strokeLinecap="butt"
      />
    </svg>
  );
};
