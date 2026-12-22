import React from 'react';

const T2MandalaDivider = ({ compact = false }) => (
  <div
    className={`w-full flex items-center justify-center ${
      compact ? 'py-3 sm:py-5' : 'py-8 sm:py-12'
    } bg-white select-none`}
    aria-hidden="true"
  >
    <svg
      width={compact ? '64' : '84'}
      height={compact ? '40' : '52'}
      viewBox="0 0 84 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="text-[#9A7D43]"
    >
      <circle cx="42" cy="26" r="14" stroke="currentColor" strokeWidth="0.9" />
      <circle cx="42" cy="26" r="8" stroke="currentColor" strokeWidth="0.7" />
      <circle cx="42" cy="26" r="2.2" fill="currentColor" />
      <path
        d="M42 4 C46 11, 46 15, 42 18 C38 15, 38 11, 42 4 Z"
        stroke="currentColor"
        strokeWidth="0.85"
      />
      <path
        d="M42 48 C46 41, 46 37, 42 34 C38 37, 38 41, 42 48 Z"
        stroke="currentColor"
        strokeWidth="0.85"
      />
      <path
        d="M16 26 C24 22, 27 22, 30 26 C27 30, 24 30, 16 26 Z"
        stroke="currentColor"
        strokeWidth="0.85"
      />
      <path
        d="M68 26 C60 22, 57 22, 54 26 C57 30, 60 30, 68 26 Z"
        stroke="currentColor"
        strokeWidth="0.85"
      />
      <path
        d="M27 11 C31 16, 33 17, 34 20 C31 20, 29 18, 27 11 Z"
        stroke="currentColor"
        strokeWidth="0.75"
      />
      <path
        d="M57 11 C53 16, 51 17, 50 20 C53 20, 55 18, 57 11 Z"
        stroke="currentColor"
        strokeWidth="0.75"
      />
      <path
        d="M27 41 C31 36, 33 35, 34 32 C31 32, 29 34, 27 41 Z"
        stroke="currentColor"
        strokeWidth="0.75"
      />
      <path
        d="M57 41 C53 36, 51 35, 50 32 C53 32, 55 34, 57 41 Z"
        stroke="currentColor"
        strokeWidth="0.75"
      />
      <line x1="2" y1="26" x2="12" y2="26" stroke="currentColor" strokeWidth="0.7" opacity="0.6" />
      <line x1="72" y1="26" x2="82" y2="26" stroke="currentColor" strokeWidth="0.7" opacity="0.6" />
    </svg>
  </div>
);

export default T2MandalaDivider;
