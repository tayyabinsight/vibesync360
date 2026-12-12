import React from 'react';

interface VibeLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

export const VibeLogo: React.FC<VibeLogoProps> = ({ size = 'md', showText = true }) => {
  const iconSize = size === 'sm' ? 24 : size === 'lg' ? 40 : 30;
  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle cx="18" cy="18" r="16" stroke="#8B5CF6" strokeWidth="2.2" />
        <circle cx="18" cy="18" r="10.5" stroke="#00E5FF" strokeWidth="1.5" strokeDasharray="4 3" />
        <rect x="11" y="14" width="2.5" height="8" rx="1.2" fill="#FF2D95" />
        <rect x="16.75" y="10" width="2.5" height="16" rx="1.2" fill="#F8FAFC" />
        <rect x="22.5" y="13" width="2.5" height="10" rx="1.2" fill="#B6FF00" />
      </svg>
      {showText && (
        <span
          className={`font-display font-bold tracking-tight text-[#F8FAFC] ${
            size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg'
          }`}
        >
          VibeSync <span className="text-[#00E5FF]">360</span>
        </span>
      )}
    </span>
  );
};
