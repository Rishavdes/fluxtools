import React from 'react';

export default function Logo({ size = 26, className = '' }) {
  return (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 100 100" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle' }}
    >
      <defs>
        <linearGradient id="flux-logo-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="var(--accent-warm)" />
        </linearGradient>
      </defs>
      {/* Premium vector F-bolt shape (Concept 1) */}
      <path 
        d="M35 15 H65 C67 15, 68 17, 67 19 L55 45 H75 C77 45, 78 48, 76 50 L38 90 C36 92, 33 90, 34 87 L44 55 H25 C23 55, 22 52, 24 50 L35 15 Z" 
        fill="url(#flux-logo-grad)" 
      />
    </svg>
  );
}
