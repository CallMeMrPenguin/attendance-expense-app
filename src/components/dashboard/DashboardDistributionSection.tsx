import React from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Shield, 
  ArrowUpRight, 
  AlertCircle, 
  CheckCircle2 
} from 'lucide-react';
import { formatVND, trunc1Dec } from '@/lib/utils';
import MaterialSymbol from '../MaterialSymbol';

interface PieSlice {
  name: string;
  value: number;
  pct: number;
  color: string;
  dashArray: string;
  dashOffset: number;
}

interface DashboardDistributionSectionProps {
  incomeSlices: PieSlice[];
  expenseSlices: PieSlice[];
  totalSelectedInc: number;
  totalSelectedExp: number;
  emergencyCurrent: number;
  accumulationCurrent: number;
  budgetPercent: number;
  isOverBudget: boolean;
  expense: number;
  totalExpBudget: number;
  setActiveTab: (tab: 'dashboard' | 'flow' | 'saving' | 'schedule' | 'settings') => void;
}

export function DashboardDistributionSection({
  incomeSlices,
  expenseSlices,
  totalSelectedInc,
  totalSelectedExp,
  emergencyCurrent,
  accumulationCurrent,
  budgetPercent,
  isOverBudget,
  expense,
  totalExpBudget,
  setActiveTab,
}: DashboardDistributionSectionProps) {
  const C = 314.16;
  const totalSavings = emergencyCurrent + accumulationCurrent;
  const emShare = totalSavings > 0 ? Math.round((emergencyCurrent / totalSavings) * 100) : 50;
  const acShare = totalSavings > 0 ? 100 - emShare : 50;
  const emLen = totalSavings > 0 ? (emergencyCurrent / totalSavings) * C : C / 2;

  return (
    <>
      {/* --- SECTION 2: Income & Expense Distribution Pie Charts Grid --- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-left">
        {/* Income Distribution Pie Chart */}
        <div className="p-5 bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] space-y-5 rounded-2xl shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Phân bổ thu nhập</h3>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {formatVND(totalSelectedInc)}
            </span>
          </div>

          {totalSelectedInc === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-500 font-medium">
              Chưa có thu nhập trong kỳ đã chọn
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="relative shrink-0 w-32 h-32">
                <svg className="w-full h-full transform -rotate-90 overflow-visible" viewBox="-12 -12 144 144">
                  <circle cx="60" cy="60" r="50" fill="transparent" className="stroke-zinc-200 dark:stroke-white/[0.14]" strokeWidth="10" />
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
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 mt-0.5 tabular-nums truncate max-w-[85px]" title={formatVND(totalSelectedInc)}>
                    {totalSelectedInc >= 1000000 ? `${trunc1Dec(totalSelectedInc / 1000000)}M` : formatVND(totalSelectedInc)}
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
        <div className="p-5 bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] space-y-5 rounded-2xl shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Phân bổ chi tiêu</h3>
            <span className="text-xs font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
              {formatVND(totalSelectedExp)}
            </span>
          </div>

          {totalSelectedExp === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-500 font-medium">
              Chưa có chi tiêu trong kỳ đã chọn
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="relative shrink-0 w-32 h-32">
                <svg className="w-full h-full transform -rotate-90 overflow-visible" viewBox="-12 -12 144 144">
                  <circle cx="60" cy="60" r="50" fill="transparent" className="stroke-zinc-200 dark:stroke-white/[0.14]" strokeWidth="10" />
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
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 mt-0.5 tabular-nums truncate max-w-[85px]" title={formatVND(totalSelectedExp)}>
                    {totalSelectedExp >= 1000000 ? `${trunc1Dec(totalSelectedExp / 1000000)}M` : formatVND(totalSelectedExp)}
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

      {/* --- SECTION 3: Savings Ratio & Budget Limit --- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-left">
        {/* Savings & Accumulation Allocation Ring */}
        <div className="p-5 bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] space-y-5 rounded-2xl shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Tỉ lệ tiết kiệm</h3>
            <button
              onClick={() => setActiveTab('saving')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>Chi tiết</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative shrink-0 w-32 h-32">
              <svg className="w-full h-full transform -rotate-90 overflow-visible" viewBox="-12 -12 144 144">
                <circle cx="60" cy="60" r="50" fill="transparent" className="stroke-zinc-200 dark:stroke-white/[0.14]" strokeWidth="10" />
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="transparent"
                  stroke="#10b981"
                  strokeWidth="10"
                  strokeDasharray={`${emLen} ${C}`}
                  strokeDashoffset={0}
                  className="transition-all duration-500"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="transparent"
                  stroke="#0ea5e9"
                  strokeWidth="10"
                  strokeDasharray={`${C - emLen} ${C}`}
                  strokeDashoffset={-emLen}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">{emShare}% / {acShare}%</span>
              </div>
            </div>

            <div className="flex-1 divide-y divide-zinc-200 dark:divide-white/[0.14] w-full">
              <div className="py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shrink-0" />
                  <div>
                    <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300 block">Quỹ dự phòng</span>
                    <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">{formatVND(emergencyCurrent)}</span>
                  </div>
                </div>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">{emShare}%</span>
              </div>

              <div className="py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-400 shrink-0" />
                  <div>
                    <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300 block">Quỹ tích lũy</span>
                    <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">{formatVND(accumulationCurrent)}</span>
                  </div>
                </div>
                <span className="text-xs font-semibold text-sky-600 dark:text-sky-400 tabular-nums">{acShare}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Budget Allocation Gauge */}
        <div className="p-5 bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] flex flex-col justify-between space-y-4 rounded-2xl shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Hạn mức ngân sách</h3>
            <span className={`text-xs font-semibold tabular-nums ${isOverBudget ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
              {budgetPercent}%
            </span>
          </div>

          <div className="space-y-3">
            <div className="h-2 bg-zinc-200/80 dark:bg-white/[0.06] rounded-full overflow-hidden w-full">
              <div
                className={`h-full rounded-full transition-all duration-500 ${isOverBudget ? 'bg-rose-500' : 'bg-indigo-500'}`}
                style={{ width: `${Math.min(100, budgetPercent)}%` }}
              />
            </div>

            <div className="flex justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
              <span>Đã chi: <strong className="text-zinc-900 dark:text-zinc-100">{formatVND(expense)}</strong></span>
              <span>Hạn mức: <strong className="text-zinc-900 dark:text-zinc-100">{formatVND(totalExpBudget)}</strong></span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
