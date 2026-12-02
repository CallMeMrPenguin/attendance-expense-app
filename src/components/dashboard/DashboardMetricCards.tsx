import React from 'react';
import { Wallet, TrendingUp, TrendingDown } from 'lucide-react';
import { formatVND } from '@/lib/utils';
import MaterialSymbol from '../MaterialSymbol';

interface DashboardMetricCardsProps {
  netWorth: number;
  income: number;
  expense: number;
  net: number;
  rollOverVal: number;
}

export function DashboardMetricCards({
  netWorth,
  income,
  expense,
  net,
  rollOverVal,
}: DashboardMetricCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 text-left">
      {/* Tổng tài sản */}
      <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm dark:shadow-none">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Tổng tài sản</span>
          <Wallet className="h-4 w-4 text-zinc-400 dark:text-zinc-500 shrink-0" />
        </div>
        <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight tabular-nums leading-none" title={formatVND(netWorth)}>
          {formatVND(netWorth)}
        </span>
      </div>

      {/* Thu nhập */}
      <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm dark:shadow-none">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Thu nhập</span>
          <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400/80 shrink-0" />
        </div>
        <div className="flex items-baseline justify-between gap-2 flex-wrap">
          <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight tabular-nums leading-none" title={formatVND(income)}>
            {formatVND(income)}
          </span>
          {rollOverVal > 0 && (
            <span className="text-[11px] font-medium text-zinc-500">
              +{formatVND(rollOverVal)} dồn
            </span>
          )}
        </div>
      </div>

      {/* Chi tiêu */}
      <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm dark:shadow-none">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Chi tiêu</span>
          <TrendingDown className="h-4 w-4 text-rose-600 dark:text-rose-400/80 shrink-0" />
        </div>
        <span className="text-2xl font-bold text-rose-600 dark:text-rose-400 tracking-tight tabular-nums leading-none" title={formatVND(expense)}>
          {formatVND(expense)}
        </span>
      </div>

      {/* Thặng dư ròng */}
      <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm dark:shadow-none">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Thặng dư ròng</span>
          <MaterialSymbol icon="currency_exchange" size={18} className="text-zinc-400 dark:text-zinc-500 shrink-0" />
        </div>
        <span className={`text-2xl font-bold tracking-tight tabular-nums leading-none ${net >= 0 ? 'text-zinc-900 dark:text-zinc-100' : 'text-rose-600 dark:text-rose-400'}`} title={formatVND(net)}>
          {formatVND(net)}
        </span>
      </div>
    </div>
  );
}
