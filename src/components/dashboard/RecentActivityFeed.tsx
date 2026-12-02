import React from 'react';
import { Clock, ArrowUpRight } from 'lucide-react';
import { formatVND, formatDateVN } from '@/lib/utils';

export interface RecentTransactionItem {
  id: string;
  desc: string;
  amount: number;
  type: 'income' | 'expense' | 'exchange';
  date: string;
  category: string;
}

interface RecentActivityFeedProps {
  recentTransactions: RecentTransactionItem[];
  setActiveTab: (tab: 'dashboard' | 'flow' | 'saving' | 'schedule' | 'settings') => void;
}

export function RecentActivityFeed({
  recentTransactions,
  setActiveTab,
}: RecentActivityFeedProps) {
  if (recentTransactions.length === 0) return null;

  return (
    <div className="p-5 bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] space-y-3 text-left rounded-2xl shadow-sm dark:shadow-none">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Giao dịch gần đây</h3>
        <button
          onClick={() => setActiveTab('flow')}
          className="text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300 flex items-center gap-1 cursor-pointer transition-colors"
        >
          <span>Xem tất cả</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="divide-y divide-zinc-200 dark:divide-white/[0.14]">
        {recentTransactions.map(t => {
          const isInc = t.type === 'income';
          const isExchange = t.type === 'exchange';
          return (
            <div key={t.id} className="py-2.5 first:pt-1 last:pb-0 flex items-center justify-between gap-4 text-xs">
              <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:gap-3">
                <span className="font-medium text-zinc-900 dark:text-zinc-100 truncate">{t.desc}</span>
                <span className="text-[11px] text-zinc-500 shrink-0">
                  {t.category}
                </span>
              </div>
              <div className="flex items-center gap-4 shrink-0 tabular-nums">
                <span className="hidden sm:inline text-[11px] text-zinc-500">
                  {formatDateVN(t.date)}
                </span>
                <span className={`font-semibold ${isInc ? 'text-emerald-600 dark:text-emerald-400' : isExchange ? 'text-sky-600 dark:text-sky-400' : 'text-rose-600 dark:text-rose-400'}`}>
                  {isInc ? '+' : isExchange ? '' : '-'}{formatVND(t.amount)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
