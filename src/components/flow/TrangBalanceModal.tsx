import React, { useState, useEffect } from 'react';
import { Wallet, X } from 'lucide-react';
import { formatNumberDots, parseNumberDots } from '@/lib/utils';
import { useToast } from '@/context/ToastContext';

interface TrangBalanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialBalance: number;
  onSave?: (val: number) => void;
}

export const TrangBalanceModal: React.FC<TrangBalanceModalProps> = ({
  isOpen,
  onClose,
  initialBalance,
  onSave,
}) => {
  const { showToast } = useToast();
  const [trangInputVal, setTrangInputVal] = useState<string>('0');

  useEffect(() => {
    if (isOpen) {
      setTrangInputVal(formatNumberDots(initialBalance || 0));
    }
  }, [isOpen, initialBalance]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.22] rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl animate-mac-modal">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-indigo-400" />
            <h3 className="text-base font-semibold text-zinc-900 dark:text-white">Số dư ban đầu — Tài khoản Trang</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white rounded-lg hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-2.5 text-left">
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            STK 9981397845
          </p>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Số dư ban đầu (VNĐ)</label>
            <input
              type="text"
              value={trangInputVal}
              onChange={(e) => setTrangInputVal(formatNumberDots(parseNumberDots(e.target.value)))}
              placeholder="Ví dụ: 5.000.000"
              className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-base font-semibold text-zinc-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500 tabular-nums"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.05] dark:hover:bg-white/[0.08] text-zinc-700 dark:text-zinc-300 font-medium text-xs rounded-xl cursor-pointer transition-colors"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={() => {
              const num = parseNumberDots(trangInputVal);
              if (onSave) {
                onSave(num);
                showToast('Đã cập nhật số dư ban đầu của Tài Khoản Trang!', 'success');
              }
              onClose();
            }}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl cursor-pointer transition-colors"
          >
            Lưu thay đổi
          </button>
        </div>
      </div>
    </div>
  );
};

export default TrangBalanceModal;
