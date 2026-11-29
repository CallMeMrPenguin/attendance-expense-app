import React from 'react';

interface RadialProgressProps {
  percentage: number;
  color: 'emerald' | 'cyan';
}

export const RadialProgress: React.FC<RadialProgressProps> = ({ percentage, color }) => {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * percentage) / 100;
  const strokeColor = color === 'emerald' ? '#10b981' : '#0ea5e9';

  return (
    <div className="relative w-18 h-18 flex items-center justify-center shrink-0">
      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 80 80">
        <circle
          cx="40"
          cy="40"
          r={radius}
          className="stroke-zinc-200 dark:stroke-white/[0.06]"
          strokeWidth="6"
          fill="transparent"
        />
        <circle
          cx="40"
          cy="40"
          r={radius}
          stroke={strokeColor}
          strokeWidth="6"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="transparent"
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>
      <span className="absolute text-xs font-bold text-zinc-900 dark:text-zinc-100 tracking-tight tabular-nums">{percentage}%</span>
    </div>
  );
};

export default RadialProgress;
