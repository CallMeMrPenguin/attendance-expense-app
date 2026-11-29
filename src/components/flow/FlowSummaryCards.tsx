import React from 'react';
import { TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import MaterialSymbol from '@/components/MaterialSymbol';
import { formatVND } from '@/lib/utils';

interface FlowSummaryCardsProps {
  projectedIncome: number;
  totalIncome: number;
  totalExpense: number;
  netValue: number;
  incomeChange: number;
  expenseChange: number;
  netChange: number;
}

export const FlowSummaryCards: React.FC<FlowSummaryCardsProps> = ({
  projectedIncome,
  totalIncome,
  totalExpense,
  netValue,
  incomeChange,
  expenseChange,
  netChange,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.08] rounded-2xl p-5 flex flex-col justify-between gap-4 text-left shadow-sm dark:shadow-none">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Thu nhập dự kiến</span>
          <MaterialSymbol icon="monitoring" size={18} className="text-zinc-400 dark:text-zinc-500 shrink-0" />
        </div>
        <span className="text-xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight tabular-nums leading-none">{formatVND(projectedIncome)}</span>
      </div>

      <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.08] rounded-2xl p-5 flex flex-col justify-between gap-4 text-left shadow-sm dark:shadow-none">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Thu nhập</span>
          <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400/80 shrink-0" />
        </div>
        <div className="space-y-1">
          <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight tabular-nums block leading-none">{formatVND(totalIncome)}</span>
          <span className={`text-[11px] font-medium block ${
            incomeChange > 0 ? 'text-emerald-600 dark:text-emerald-400' : incomeChange < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-500'
          }`}>
            {incomeChange > 0 ? `+${incomeChange}%` : `${incomeChange}%`} so với tháng trước
          </span>
        </div>
      </div>

      <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.08] rounded-2xl p-5 flex flex-col justify-between gap-4 text-left shadow-sm dark:shadow-none">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Chi tiêu</span>
          <TrendingDown className="h-4 w-4 text-rose-600 dark:text-rose-400/80 shrink-0" />
        </div>
        <div className="space-y-1">
          <span className="text-xl font-bold text-rose-600 dark:text-rose-400 tracking-tight tabular-nums block leading-none">{formatVND(totalExpense)}</span>
          <span className={`text-[11px] font-medium block ${
            expenseChange > 0 ? 'text-rose-600 dark:text-rose-400' : expenseChange < 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-500'
          }`}>
            {expenseChange > 0 ? `+${expenseChange}%` : `${expenseChange}%`} so với tháng trước
          </span>
        </div>
      </div>

      <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.08] rounded-2xl p-5 flex flex-col justify-between gap-4 text-left shadow-sm dark:shadow-none">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Thặng dư</span>
          <DollarSign className="h-4 w-4 text-zinc-400 dark:text-zinc-500 shrink-0" />
        </div>
        <div className="space-y-1">
          <span className={`text-xl font-bold tracking-tight tabular-nums block leading-none ${netValue >= 0 ? 'text-zinc-900 dark:text-zinc-100' : 'text-rose-600 dark:text-rose-400'}`}>{formatVND(netValue)}</span>
          <span className={`text-[11px] font-medium block ${
            netChange > 0 ? 'text-emerald-600 dark:text-emerald-400' : netChange < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-500'
          }`}>
            {netChange > 0 ? `+${netChange}%` : `${netChange}%`} so với tháng trước
          </span>
        </div>
      </div>
    </div>
  );
};

export default FlowSummaryCards;
