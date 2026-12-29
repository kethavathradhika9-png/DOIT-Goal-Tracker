import React, { useId } from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 'md', inverted = false }) => {
  const uid = useId().replace(/:/g, '');
  const ringGradId = `orvetha-ring-${uid}`;
  const coreGradId = `orvetha-core-${uid}`;

  const iconDim = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const textSize =
    size === 'sm' ? 'text-[0.95rem]' : size === 'lg' ? 'text-xl' : 'text-[1.0625rem]';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconDim}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={ringGradId} x1="4" y1="6" x2="36" y2="34" gradientUnits="userSpaceOnUse">
            <stop stopColor="#C084FC" />
            <stop offset="0.52" stopColor="#7C3AED" />
            <stop offset="1" stopColor="#4F46E5" />
          </linearGradient>
          <radialGradient id={coreGradId} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(20 20) rotate(90) scale(9)">
            <stop stopColor="#A855F7" />
            <stop offset="0.7" stopColor="#581C87" />
            <stop offset="1" stopColor="#0B0914" />
          </radialGradient>
        </defs>

        {/* Obsidian square housing matching the black-and-purple orbital brand identity */}
        <rect
          width="40"
          height="40"
          rx="11"
          fill="#07060C"
          stroke={`url(#${ringGradId})`}
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />

        {/* Primary tilted orbital ring */}
        <ellipse
          cx="20"
          cy="20"
          rx="13.5"
          ry="6"
          transform="rotate(-28 20 20)"
          stroke={`url(#${ringGradId})`}
          strokeWidth="1.9"
        />

        {/* Secondary counter-tilted orbital ring */}
        <ellipse
          cx="20"
          cy="20"
          rx="13.5"
          ry="5.6"
          transform="rotate(34 20 20)"
          stroke="#A78BFA"
          strokeOpacity="0.65"
          strokeWidth="1.25"
        />

        {/* Subtle outer halo arc */}
        <circle cx="20" cy="20" r="9.5" stroke="#7C3AED" strokeOpacity="0.28" strokeWidth="1" />

        {/* Central dark obsidian-amethyst core */}
        <circle cx="20" cy="20" r="5.2" fill={`url(#${coreGradId})`} />
        <circle cx="20" cy="20" r="2.2" fill="#E9D5FF" fillOpacity="0.9" />

        {/* Orbital satellite node */}
        <circle cx="30.8" cy="13.8" r="1.75" fill="#D8B4FE" />
      </svg>

      <span className={`font-display font-extrabold tracking-[0.06em] leading-none ${textSize}`}>
        <span className={inverted ? 'text-white' : 'text-[#0F0A1F] dark:text-white'}>ORVETHA</span>{' '}
        <span className="bg-gradient-to-r from-[#A855F7] to-[#6366F1] bg-clip-text text-transparent font-bold">
          AI
        </span>
      </span>
    </span>
  );
};
