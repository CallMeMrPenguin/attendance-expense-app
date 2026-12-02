import React from 'react';
import { createPortal } from 'react-dom';
import { Shield, TrendingUp, X } from 'lucide-react';
import { formatNumberDots, parseNumberDots } from '@/lib/utils';
import CustomDatePicker from '@/components/CustomDatePicker';

interface SavingTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  quickFund: 'emergency' | 'accumulation';
  quickAction: 'deposit' | 'withdraw';
  quickAmount: string;
  setQuickAmount: (val: string) => void;
  quickDate: string;
  setQuickDate: (val: string) => void;
  quickNote: string;
  setQuickNote: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const SavingTransactionModal: React.FC<SavingTransactionModalProps> = ({
  isOpen,
  onClose,
  quickFund,
  quickAction,
  quickAmount,
  setQuickAmount,
  quickDate,
  setQuickDate,
  quickNote,
  setQuickNote,
  onSubmit,
}) => {
  if (!isOpen) return null;

  return createPortal(
    <div 
      className="fixed inset-0 bg-black/85 z-[99999] flex items-center justify-center p-4 overflow-hidden pointer-events-auto select-none"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.22] rounded-2xl w-full max-w-md p-6 relative shadow-2xl text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              {quickAction === 'deposit' ? 'Nạp tiền vào quỹ' : 'Rút tiền khỏi quỹ'}
            </h3>
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              {quickFund === 'emergency' ? 'Quỹ dự phòng' : 'Quỹ tích lũy'}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400 block">
              Số tiền (đ) *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={formatNumberDots(quickAmount)}
              onChange={(e) => setQuickAmount(parseNumberDots(e.target.value) ? parseNumberDots(e.target.value).toString() : '')}
              placeholder="5.000.000"
              className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-base font-semibold text-zinc-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500 tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400 block">
              Ngày ghi nhận *
            </label>
            <CustomDatePicker
              value={quickDate}
              onChange={setQuickDate}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400 block">
              Ghi chú
            </label>
            <input
              type="text"
              value={quickNote}
              onChange={(e) => setQuickNote(e.target.value)}
              placeholder={quickAction === 'deposit' ? 'Chuyển tiền vào quỹ...' : 'Rút chi tiêu phát sinh...'}
              className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-xs font-medium text-zinc-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-700 dark:text-zinc-300 font-semibold text-xs rounded-xl cursor-pointer transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              className={`flex-1 py-2.5 font-semibold text-xs rounded-xl cursor-pointer transition-colors text-white ${
                quickAction === 'deposit'
                  ? 'bg-emerald-600 hover:bg-emerald-500'
                  : 'bg-rose-600 hover:bg-rose-500'
              }`}
            >
              {quickAction === 'deposit' ? 'Nạp tiền' : 'Rút tiền'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default SavingTransactionModal;
