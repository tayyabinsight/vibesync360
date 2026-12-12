import React, { useRef } from 'react';

interface RotaryKnobProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  accentColor?: string;
  formatValue?: (val: number) => string;
  onChange: (next: number) => void;
}

export const RotaryKnob: React.FC<RotaryKnobProps> = ({
  label,
  value,
  min,
  max,
  step = 0.01,
  unit = '',
  accentColor = '#8B5CF6',
  formatValue,
  onChange,
}) => {
  const dragStartRef = useRef<{ y: number; startVal: number } | null>(null);
  const ratio = Math.max(0, Math.min(1, (value - min) / (max - min || 1)));
  const angle = -135 + ratio * 270;

  const clampAndStep = (raw: number) => {
    const stepped = Math.round(raw / step) * step;
    return Math.max(min, Math.min(max, Number(stepped.toFixed(4))));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { y: e.clientY, startVal: value };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragStartRef.current) return;
    const dy = dragStartRef.current.y - e.clientY;
    const range = max - min;
    const next = clampAndStep(dragStartRef.current.startVal + (dy / 110) * range);
    onChange(next);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragStartRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragStartRef.current = null;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const delta = (max - min) * 0.05;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      onChange(clampAndStep(value + delta));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange(clampAndStep(value - delta));
    }
  };

  const displayStr = formatValue ? formatValue(value) : `${Math.round(value)}${unit}`;

  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      <button
        type="button"
        role="slider"
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        title={`${label}: ${displayStr} (drag vertically or use arrow keys)`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onKeyDown={handleKeyDown}
        className="relative w-11 h-11 rounded-full bg-[#141522] border border-white/10 hover:border-white/25 flex items-center justify-center cursor-ns-resize transition-colors"
      >
        <svg viewBox="0 0 44 44" className="w-full h-full pointer-events-none">
          <circle
            cx="22"
            cy="22"
            r="17"
            fill="none"
            stroke="#25273A"
            strokeWidth="3"
            strokeDasharray="80 107"
            strokeDashoffset="-13"
            transform="rotate(135 22 22)"
          />
          <circle
            cx="22"
            cy="22"
            r="17"
            fill="none"
            stroke={accentColor}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={`${Math.max(2, ratio * 80)} 107`}
            transform="rotate(135 22 22)"
          />
          <g transform={`rotate(${angle} 22 22)`}>
            <line
              x1="22"
              y1="22"
              x2="22"
              y2="8"
              stroke="#F8FAFC"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </button>
      <div className="text-center leading-tight">
        <div className="text-[11px] font-medium text-[#9495A8] whitespace-nowrap">{label}</div>
        <div className="text-[11px] font-mono tabular-nums text-[#F8FAFC]">{displayStr}</div>
      </div>
    </div>
  );
};
