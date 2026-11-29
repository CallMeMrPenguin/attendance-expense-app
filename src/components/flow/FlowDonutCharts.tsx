import React from 'react';
import { TrendingUp, TrendingDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatVND, trunc1Dec } from '@/lib/utils';
import { useTheme } from '@/context/ThemeContext';

export interface PieSlice {
  name: string;
  value: number;
  color: string;
  pct: number;
  dashArray: string;
  dashOffset: number;
}

interface FlowDonutChartsProps {
  distMode: 'month' | 'avg_year';
  setDistMode: (mode: 'month' | 'avg_year') => void;
  distYear: number;
  setDistYear: React.Dispatch<React.SetStateAction<number>>;
  totalPieInc: number;
  totalPieExp: number;
  incomeSlices: PieSlice[];
  expenseSlices: PieSlice[];
}

export const FlowDonutCharts: React.FC<FlowDonutChartsProps> = ({
  distMode,
  setDistMode,
  distYear,
  setDistYear,
  totalPieInc,
  totalPieExp,
  incomeSlices,
  expenseSlices,
}) => {
  const { isDark } = useTheme();
  const trackStroke = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';

  return (
    <div className="space-y-4 text-left">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">Phân bổ danh mục</span>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Sliding Pill Indicator Segmented Control */}
          <div className="relative flex bg-zinc-200/70 dark:bg-[#111216] p-1 rounded-xl border border-zinc-200 dark:border-white/[0.08] text-xs shrink-0 font-medium select-none">
            <div
              className="absolute top-1 bottom-1 rounded-lg bg-white shadow-sm dark:bg-[#27272a] dark:shadow-none transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] pointer-events-none"
              style={{
                left: distMode === 'month' ? '4px' : 'calc(50% + 2px)',
                width: 'calc(50% - 6px)'
              }}
            />
            <button
              type="button"
              onClick={() => setDistMode('month')}
              className={`flex-1 relative z-10 px-3 py-1 text-center transition-colors cursor-pointer ${
                distMode === 'month' ? 'text-zinc-900 dark:text-white font-semibold' : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Theo tháng
            </button>
            <button
              type="button"
              onClick={() => setDistMode('avg_year')}
              className={`flex-1 relative z-10 px-3 py-1 text-center transition-colors cursor-pointer ${
                distMode === 'avg_year' ? 'text-zinc-900 dark:text-white font-semibold' : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Trung bình tháng
            </button>
          </div>

          {distMode === 'avg_year' && (
            <div className="flex items-center gap-1 bg-white dark:bg-[#111216] px-2 py-1 rounded-xl border border-zinc-200 dark:border-white/[0.08] text-xs font-medium text-zinc-700 dark:text-zinc-200 shadow-sm dark:shadow-none">
              <button
                type="button"
                onClick={() => setDistYear(y => y - 1)}
                className="p-0.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white rounded hover:bg-zinc-100 dark:hover:bg-white/5 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-1">{distYear}</span>
              <button
                type="button"
                onClick={() => setDistYear(y => y + 1)}
                className="p-0.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white rounded hover:bg-zinc-100 dark:hover:bg-white/5 cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Income Distribution Pie Chart */}
        <div className="p-5 bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.08] space-y-5 rounded-2xl shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Thu nhập theo danh mục</h3>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {distMode === 'avg_year' ? `${formatVND(totalPieInc)}/tháng` : formatVND(totalPieInc)}
            </span>
          </div>

          {totalPieInc === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-500 font-medium">
              Chưa có thu nhập trong khoảng thời gian này
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="relative shrink-0 w-32 h-32">
                <svg className="w-full h-full transform -rotate-90 overflow-visible" viewBox="-12 -12 144 144">
                  <circle cx="60" cy="60" r="50" fill="transparent" stroke={trackStroke} strokeWidth="10" />
                  {incomeSlices.map((s, idx) => (
                    <circle
                      key={idx}
                      cx="60"
                      cy="60"
                      r="50"
                      fill="transparent"
                      stroke={s.color}
                      strokeWidth="10"
                      strokeDasharray={s.dashArray}
                      strokeDashoffset={s.dashOffset}
                      strokeLinecap={incomeSlices.length > 1 ? 'butt' : 'round'}
                      className="transition-opacity duration-200 hover:opacity-80 cursor-pointer"
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">Thu nhập</span>
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 mt-0.5 tabular-nums truncate max-w-[85px]" title={formatVND(totalPieInc)}>
                    {totalPieInc >= 1000000 ? `${trunc1Dec(totalPieInc / 1000000)}M` : formatVND(totalPieInc)}
                  </span>
                </div>
              </div>

              <div className="flex-1 space-y-2.5 w-full">
                {incomeSlices.map((s, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                        <span className="text-zinc-700 dark:text-zinc-200 font-medium truncate">{s.name}</span>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                        <span className="text-zinc-500 dark:text-zinc-400 text-[11px]">{formatVND(s.value)}</span>
                        <span className="text-zinc-900 dark:text-zinc-100 font-semibold w-8 text-right">{s.pct}%</span>
                      </div>
                    </div>
                    <div className="h-1.5 bg-zinc-200/80 dark:bg-white/[0.06] rounded-full overflow-hidden w-full">
                      <div className="h-full rounded-full transition-all duration-300" style={{ width: `${s.pct}%`, backgroundColor: s.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Expense Distribution Pie Chart */}
        <div className="p-5 bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.08] space-y-5 rounded-2xl shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Chi tiêu theo danh mục</h3>
            <span className="text-xs font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
              {distMode === 'avg_year' ? `${formatVND(totalPieExp)}/tháng` : formatVND(totalPieExp)}
            </span>
          </div>

          {totalPieExp === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-500 font-medium">
              Chưa có chi tiêu trong khoảng thời gian này
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="relative shrink-0 w-32 h-32">
                <svg className="w-full h-full transform -rotate-90 overflow-visible" viewBox="-12 -12 144 144">
                  <circle cx="60" cy="60" r="50" fill="transparent" stroke={trackStroke} strokeWidth="10" />
                  {expenseSlices.map((s, idx) => (
                    <circle
                      key={idx}
                      cx="60"
                      cy="60"
                      r="50"
                      fill="transparent"
                      stroke={s.color}
                      strokeWidth="10"
                      strokeDasharray={s.dashArray}
                      strokeDashoffset={s.dashOffset}
                      strokeLinecap={expenseSlices.length > 1 ? 'butt' : 'round'}
                      className="transition-opacity duration-200 hover:opacity-80 cursor-pointer"
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">Chi tiêu</span>
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 mt-0.5 tabular-nums truncate max-w-[85px]" title={formatVND(totalPieExp)}>
                    {totalPieExp >= 1000000 ? `${trunc1Dec(totalPieExp / 1000000)}M` : formatVND(totalPieExp)}
                  </span>
                </div>
              </div>

              <div className="flex-1 space-y-2.5 w-full">
                {expenseSlices.map((s, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                        <span className="text-zinc-700 dark:text-zinc-200 font-medium truncate">{s.name}</span>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                        <span className="text-zinc-500 dark:text-zinc-400 text-[11px]">{formatVND(s.value)}</span>
                        <span className="text-zinc-900 dark:text-zinc-100 font-semibold w-8 text-right">{s.pct}%</span>
                      </div>
                    </div>
                    <div className="h-1.5 bg-zinc-200/80 dark:bg-white/[0.06] rounded-full overflow-hidden w-full">
                      <div className="h-full rounded-full transition-all duration-300" style={{ width: `${s.pct}%`, backgroundColor: s.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FlowDonutCharts;
