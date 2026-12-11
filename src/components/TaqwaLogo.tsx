import React from 'react';

interface TaqwaLogoProps {
  variant?: 'dark' | 'light';
  showTagline?: boolean;
}

export const TaqwaLogo: React.FC<TaqwaLogoProps> = ({
  variant = 'dark',
  showTagline = false,
}) => {
  const isLight = variant === 'light';
  return (
    <span className="inline-flex items-center gap-3 whitespace-nowrap shrink-0 select-none">
      {/* Architectural Green & Navy geometric emblem */}
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="34"
          height="34"
          rx="4"
          fill={isLight ? '#F5F3ED' : '#102B2B'}
          stroke={isLight ? '#B99B65' : '#14243D'}
          strokeWidth="1.5"
        />
        <path
          d="M9 26V13.5L18 7.5L27 13.5V26"
          stroke={isLight ? '#102B2B' : '#F5F3ED'}
          strokeWidth="2"
          strokeLinecap="square"
        />
        <path
          d="M14.5 26V17.5H21.5V26"
          stroke="#B99B65"
          strokeWidth="1.8"
          strokeLinecap="square"
        />
        <rect
          x="16.5"
          y="12"
          width="3"
          height="3"
          fill={isLight ? '#14243D' : '#B99B65'}
        />
      </svg>

      <span className="flex flex-col leading-none">
        <span
          className={`font-serif text-lg font-semibold tracking-wide ${
            isLight ? 'text-[#F5F3ED]' : 'text-[#102B2B]'
          }`}
        >
          TAQWA REALTOR
        </span>
        {showTagline && (
          <span
            className={`mt-1 text-[10px] tracking-[0.2em] uppercase ${
              isLight ? 'text-[#B99B65]' : 'text-[#14243D]/70'
            }`}
          >
            Where Luxury Meets Living
          </span>
        )}
      </span>
    </span>
  );
};
