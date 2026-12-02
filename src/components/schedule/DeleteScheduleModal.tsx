import React from 'react';
import { Trash2, Loader2 } from 'lucide-react';
import { ScheduleWorkSummary } from '@/lib/utils';

interface DeleteScheduleModalProps {
  isOpen: boolean;
  schedule: ScheduleWorkSummary | null;
  selectedMonth: string;
  scope: 'month' | 'all';
  setScope: (scope: 'month' | 'all') => void;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const DeleteScheduleModal: React.FC<DeleteScheduleModalProps> = ({
  isOpen,
  schedule,
  selectedMonth,
  scope,
  setScope,
  isDeleting,
  onClose,
  onConfirm,
}) => {
  if (!isOpen || !schedule) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/85 transition-opacity cursor-pointer"
        onClick={() => !isDeleting && onClose()}
      />
      <div className="relative w-full max-w-md bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.22] rounded-2xl p-6 shadow-2xl z-10 flex flex-col gap-4 text-left animate-mac-dropdown">
        <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-semibold text-base">
          <Trash2 className="h-5 w-5 shrink-0" />
          <span>Xóa lịch trình</span>
        </div>

        <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
          Chọn phạm vi xóa cho <strong className="text-zinc-900 dark:text-white">{schedule.name}</strong>:
        </p>

        {/* Scope selection */}
        <div className="space-y-2">
          <label
            onClick={() => setScope('month')}
            className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
              scope === 'month'
                ? 'bg-rose-500/10 border-rose-500/40 text-zinc-900 dark:text-white'
                : 'bg-zinc-50 dark:bg-white/[0.02] border-zinc-200 dark:border-white/[0.15] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            <input
              type="radio"
              name="scheduleScope"
              checked={scope === 'month'}
              onChange={() => setScope('month')}
              className="mt-0.5 accent-rose-500 cursor-pointer"
            />
            <div className="text-xs">
              <span className="font-semibold block text-zinc-900 dark:text-white">
                Chỉ trong tháng {selectedMonth} ({schedule.totalShifts} ca)
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 block">
                Xóa các ca trong tháng này và không tự động khôi phục lại.
              </span>
            </div>
          </label>

          <label
            onClick={() => setScope('all')}
            className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
              scope === 'all'
                ? 'bg-rose-500/10 border-rose-500/40 text-zinc-900 dark:text-white'
                : 'bg-zinc-50 dark:bg-white/[0.02] border-zinc-200 dark:border-white/[0.15] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            <input
              type="radio"
              name="scheduleScope"
              checked={scope === 'all'}
              onChange={() => setScope('all')}
              className="mt-0.5 accent-rose-500 cursor-pointer"
            />
            <div className="text-xs">
              <span className="font-semibold block text-zinc-900 dark:text-white">
                Xóa vĩnh viễn (tất cả các tháng)
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 block">
                Xóa hoàn toàn lịch trình trên toàn hệ thống.
              </span>
            </div>
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-700 dark:text-zinc-300 font-medium text-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onConfirm}
            className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer disabled:opacity-50"
          >
            {isDeleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{isDeleting ? 'Đang xóa...' : 'Xóa'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteScheduleModal;
