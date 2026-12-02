import React from 'react';
import { Shield, Plus, ArrowDownRight } from 'lucide-react';
import { formatVND, formatNumberDots, parseNumberDots } from '@/lib/utils';
import MaterialSymbol from '@/components/MaterialSymbol';
import RadialProgress from './RadialProgress';

interface SavingFundCardsProps {
  userId: string;
  emergencyCurrent: number;
  emergencyTarget: number;
  accumulationCurrent: number;
  accumulationTarget: number;
  saveEmergencyTarget: (userId: string, val: number) => void;
  saveAccumulationTarget: (userId: string, val: number) => void;
  onOpenQuickModal: (fund: 'emergency' | 'accumulation', action: 'deposit' | 'withdraw') => void;
}

export const SavingFundCards: React.FC<SavingFundCardsProps> = ({
  userId,
  emergencyCurrent,
  emergencyTarget,
  accumulationCurrent,
  accumulationTarget,
  saveEmergencyTarget,
  saveAccumulationTarget,
  onOpenQuickModal,
}) => {
  const emPercent = Math.min(100, Math.round((emergencyCurrent / Math.max(1, emergencyTarget)) * 100));
  const acPercent = Math.min(100, Math.round((accumulationCurrent / Math.max(1, accumulationTarget)) * 100));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Quỹ Dự Phòng */}
      <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-2xl p-5 flex flex-col justify-between space-y-5 text-left shadow-sm dark:shadow-none">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Quỹ dự phòng</span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {emPercent}% mục tiêu
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <p className="text-2xl sm:text-3xl font-bold text-emerald-600 dark:text-emerald-400 leading-none tracking-tight tabular-nums">
                {formatVND(emergencyCurrent)}
              </p>

              <div className="flex items-center gap-1.5 text-zinc-400">
                <span className="text-xs font-medium text-zinc-500">Mục tiêu</span>
                <input
                  type="text"
                  value={formatNumberDots(emergencyTarget)}
                  onChange={(e) => {
                    saveEmergencyTarget(userId, parseNumberDots(e.target.value));
                  }}
                  className="w-28 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-lg px-2 py-1 text-xs font-semibold text-zinc-900 dark:text-zinc-100 text-right tabular-nums focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-400 transition-colors"
                />
                <span className="text-xs text-zinc-500">đ</span>
              </div>
            </div>

            <RadialProgress percentage={emPercent} color="emerald" />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenQuickModal('emergency', 'deposit')}
            className="flex-1 py-2 px-3 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-400 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nạp tiền</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickModal('emergency', 'withdraw')}
            className="flex-1 py-2 px-3 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.05] dark:hover:bg-white/[0.09] text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowDownRight className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
            <span>Rút tiền</span>
          </button>
        </div>
      </div>

      {/* Quỹ Tích Lũy */}
      <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-2xl p-5 flex flex-col justify-between space-y-5 text-left shadow-sm dark:shadow-none">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Quỹ tích lũy</span>
            <span className="text-xs font-semibold text-sky-600 dark:text-sky-400 tabular-nums">
              {acPercent}% mục tiêu
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <p className="text-2xl sm:text-3xl font-bold text-sky-600 dark:text-sky-400 leading-none tracking-tight tabular-nums">
                {formatVND(accumulationCurrent)}
              </p>

              <div className="flex items-center gap-1.5 text-zinc-400">
                <span className="text-xs font-medium text-zinc-500">Mục tiêu</span>
                <input
                  type="text"
                  value={formatNumberDots(accumulationTarget)}
                  onChange={(e) => {
                    saveAccumulationTarget(userId, parseNumberDots(e.target.value));
                  }}
                  className="w-28 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-lg px-2 py-1 text-xs font-semibold text-zinc-900 dark:text-zinc-100 text-right tabular-nums focus:outline-none focus:border-sky-500 dark:focus:border-sky-400 transition-colors"
                />
                <span className="text-xs text-zinc-500">đ</span>
              </div>
            </div>

            <RadialProgress percentage={acPercent} color="cyan" />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenQuickModal('accumulation', 'deposit')}
            className="flex-1 py-2 px-3 bg-sky-500/15 hover:bg-sky-500/25 text-sky-700 dark:text-sky-400 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nạp tiền</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickModal('accumulation', 'withdraw')}
            className="flex-1 py-2 px-3 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.05] dark:hover:bg-white/[0.09] text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowDownRight className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
            <span>Rút tiền</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default SavingFundCards;
