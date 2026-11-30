import React from 'react';

export const BrandLogo: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'md' }) => {
  const dim = size === 'sm' ? 34 : 40;
  return (
    <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="16"
          fill="#FF5A36"
          stroke="#18181B"
          strokeWidth="3.5"
        />
        <path
          d="M19 25H42L39 48C38.6 50.2 36.8 52 34.5 52H26.5C24.2 52 22.4 50.2 22 48L19 25Z"
          fill="#FFFFFF"
          stroke="#18181B"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M20.5 33H40.5L39.4 42H21.6L20.5 33Z"
          fill="#FACC15"
          stroke="#18181B"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <rect
          x="16.5"
          y="19.5"
          width="28"
          height="6"
          rx="3"
          fill="#FFFFFF"
          stroke="#18181B"
          strokeWidth="3"
        />
        <path d="M33 19.5L37.5 10" stroke="#18181B" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="44" cy="18" r="10" fill="#FACC15" stroke="#18181B" strokeWidth="3" />
        <path
          d="M44 12.5L45.7 16L49.5 16.5L46.7 19.2L47.4 23L44 21.2L40.6 23L41.3 19.2L38.5 16.5L42.3 16L44 12.5Z"
          fill="#FFFFFF"
          stroke="#18181B"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-display text-2xl font-bold tracking-tight text-[#18181B]">
        Skip<span className="text-[#FF5A36]">Sip</span>
      </span>
    </div>
  );
};
