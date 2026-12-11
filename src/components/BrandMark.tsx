import React from 'react';

interface BrandMarkProps {
  className?: string;
  showWordmark?: boolean;
  size?: number;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  className = '',
  showWordmark = true,
  size = 28,
}) => {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M16 2.5L4.5 7.25V15.5C4.5 22.85 9.41 28.95 16 30.5C22.59 28.95 27.5 22.85 27.5 15.5V7.25L16 2.5Z"
          fill="#0F172A"
        />
        <path
          d="M16 4.75L6.75 8.6V15.5C6.75 21.55 10.69 26.64 16 28.12C21.31 26.64 25.25 21.55 25.25 15.5V8.6L16 4.75Z"
          stroke="#2563EB"
          strokeWidth="1.25"
        />
        <path
          d="M11.25 16.25L14.5 19.5L21 12.75"
          stroke="#34D399"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span className="font-display text-lg font-bold tracking-tight text-slate-900">
          CatalogGuard
        </span>
      )}
    </span>
  );
};
