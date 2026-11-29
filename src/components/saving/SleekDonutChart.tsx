import React from 'react';

interface SleekDonutChartProps {
  emergencyAmount: number;
  accumulationAmount: number;
}

export const SleekDonutChart: React.FC<SleekDonutChartProps> = ({ emergencyAmount, accumulationAmount }) => {
  const total = emergencyAmount + accumulationAmount;
  const emShare = total > 0 ? Math.round((emergencyAmount / total) * 100) : 50;
  const acShare = total > 0 ? 100 - emShare : 50;

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const emOffset = circumference - (circumference * emShare) / 100;
  const acOffset = circumference - (circumference * acShare) / 100;

  return (
    <div className="relative w-full py-2 flex flex-col items-center justify-center space-y-4">
      {/* Sleek Ring Donut */}
      <div className="relative w-40 h-40 flex items-center justify-center">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 140 140">
          {/* Background Ring Track */}
          <circle
            cx="70"
            cy="70"
            r={radius}
            className="stroke-zinc-200 dark:stroke-white/[0.06]"
            strokeWidth="12"
            fill="transparent"
          />

          {/* Quỹ Dự Phòng */}
          <circle
            cx="70"
            cy="70"
            r={radius}
            stroke="#10b981"
            strokeWidth="12"
            strokeDasharray={circumference}
            strokeDashoffset={emOffset}
            strokeLinecap="round"
            fill="transparent"
            style={{ transition: 'all 0.5s ease' }}
          />

          {/* Quỹ Tích Lũy */}
          <circle
            cx="70"
            cy="70"
            r={radius}
            stroke="#0ea5e9"
            strokeWidth="12"
            strokeDasharray={circumference}
            strokeDashoffset={acOffset}
            strokeLinecap="round"
            fill="transparent"
            transform={`rotate(${(emShare / 100) * 360} 70 70)`}
            style={{ transition: 'all 0.5s ease' }}
          />
        </svg>

        {/* Center Ratio Display */}
        <div className="absolute flex items-center justify-center text-center">
          <span className="text-base font-bold text-zinc-900 dark:text-zinc-100 leading-none tabular-nums">{emShare}% / {acShare}%</span>
        </div>
      </div>

      {/* Clean Flat Legend */}
      <div className="w-full divide-y divide-zinc-200 dark:divide-white/[0.06] pt-1">
        <div className="py-2 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            <span className="font-medium text-zinc-600 dark:text-zinc-300">Quỹ Dự Phòng</span>
          </div>
          <span className="font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">{emShare}%</span>
        </div>

        <div className="py-2 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-sky-500 dark:bg-sky-400" />
            <span className="font-medium text-zinc-600 dark:text-zinc-300">Quỹ Tích Lũy</span>
          </div>
          <span className="font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">{acShare}%</span>
        </div>
      </div>
    </div>
  );
};

export default SleekDonutChart;
