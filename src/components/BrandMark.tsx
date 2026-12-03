import React from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 'md', inverted = false }) => {
  const iconDim = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-9 w-9' : 'h-8 w-8';
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-[1.125rem]';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconDim}
        aria-hidden="true"
      >
        <rect
          width="36"
          height="36"
          rx="9"
          fill={inverted ? '#FFFFFF' : '#111827'}
          className="dark:fill-white"
        />
        {/* Ascending geometric action mark: step + forward achievement vector */}
        <path
          d="M9 22.5L14.5 27L27 11.5"
          stroke={inverted ? '#4F46E5' : '#FFFFFF'}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="dark:stroke-[#4F46E5]"
        />
        <path
          d="M20.5 11.5H27V18"
          stroke="#4F46E5"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`font-display font-extrabold tracking-[-0.04em] leading-none ${textSize} ${
          inverted ? 'text-white' : 'text-[#111827] dark:text-white'
        }`}
      >
        DOIT
      </span>
    </span>
  );
};
