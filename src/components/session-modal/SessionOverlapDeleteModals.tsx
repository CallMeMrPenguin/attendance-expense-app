import React from 'react';
import { AlertTriangle, Trash2, Loader2 } from 'lucide-react';
import { formatDateVN, Session } from '@/lib/utils';

interface SiblingCheck {
  id?: string;
  checked: boolean;
  date: string;
  day_of_week: string;
  time: string;
  duration: number;
}

interface SessionOverlapDeleteModalsProps {
  session: Session;
  showOverlapModal: boolean;
  warningMsg: string;
  onCancelOverlap: () => void;
  onConfirmOverlap: () => void;
  showDeleteConfirmModal: boolean;
  deleteScope: 'single' | 'month' | 'all';
  setDeleteScope: (scope: 'single' | 'month' | 'all') => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
  siblings: SiblingCheck[];
  loading: boolean;
}

export const SessionOverlapDeleteModals: React.FC<SessionOverlapDeleteModalsProps> = ({
  session,
  showOverlapModal,
  warningMsg,
  onCancelOverlap,
  onConfirmOverlap,
  showDeleteConfirmModal,
  deleteScope,
  setDeleteScope,
  onCancelDelete,
  onConfirmDelete,
  siblings,
  loading,
}) => {
  return (
    <>
      {/* Overlap Warning Custom Modal */}
      {showOverlapModal && (
        <div className="fixed inset-0 bg-black/85 z-[120] flex items-center justify-center p-4 animate-mac-backdrop">
          <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.22] rounded-2xl p-6 max-w-lg w-full shadow-2xl flex flex-col gap-4 text-left animate-mac-modal text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center gap-2 text-amber-400 font-semibold text-base">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>Trùng / gần lịch dạy</span>
            </div>
      <pre className="text-xs text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-[#09090b] p-3.5 rounded-xl whitespace-pre-wrap font-sans leading-relaxed max-h-[220px] overflow-y-auto border border-zinc-200 dark:border-white/[0.18]">
        {warningMsg}
      </pre>
      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancelOverlap}
          className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-700 dark:text-zinc-300 text-xs font-medium rounded-xl cursor-pointer transition-colors"
        >
          Hủy
        </button>
        <button
          type="button"
          onClick={onConfirmOverlap}
          className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold rounded-xl cursor-pointer transition-colors"
        >
          Vẫn lưu
        </button>
      </div>
    </div>
  </div>
)}

{/* Delete Sessions Custom Modal with Scope Selection */}
{showDeleteConfirmModal && (
  <div className="fixed inset-0 bg-black/85 z-[120] flex items-center justify-center p-4 animate-mac-backdrop">
    <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.22] rounded-2xl p-6 max-w-lg w-full shadow-2xl flex flex-col gap-4 text-left animate-mac-modal text-zinc-900 dark:text-zinc-100">
      <div className="flex items-center gap-2 text-rose-400 font-semibold text-base">
        <Trash2 className="h-5 w-5 shrink-0" />
        <span>Xóa ca dạy</span>
      </div>

      <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
        Chọn phạm vi xóa cho <strong className="text-zinc-900 dark:text-white">{session.job_name || session.student_name}</strong>:
      </p>

      {/* Scope Selection Options */}
      <div className="space-y-2">
        <label
          onClick={() => setDeleteScope('single')}
          className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
            deleteScope === 'single'
              ? 'bg-rose-500/10 border-rose-500/40 text-zinc-900 dark:text-white'
              : 'bg-zinc-50 dark:bg-white/[0.02] border-zinc-200 dark:border-white/[0.15] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          <input
            type="radio"
            name="editDeleteScope"
            checked={deleteScope === 'single'}
            onChange={() => setDeleteScope('single')}
            className="mt-0.5 accent-rose-500 cursor-pointer"
          />
          <div className="text-xs">
            <span className="font-semibold block text-zinc-900 dark:text-white">
              Chỉ ca này ({formatDateVN(session.date)})
            </span>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 block">
              Các buổi khác trong tháng giữ nguyên.
            </span>
          </div>
        </label>

        <label
          onClick={() => setDeleteScope('month')}
          className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
            deleteScope === 'month'
              ? 'bg-rose-500/10 border-rose-500/40 text-zinc-900 dark:text-white'
              : 'bg-zinc-50 dark:bg-white/[0.02] border-zinc-200 dark:border-white/[0.15] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          <input
            type="radio"
            name="editDeleteScope"
            checked={deleteScope === 'month'}
            onChange={() => setDeleteScope('month')}
            className="mt-0.5 accent-rose-500 cursor-pointer"
          />
          <div className="text-xs">
            <span className="font-semibold block text-zinc-900 dark:text-white">
              Tất cả ca trong tháng {session.month_year} ({siblings.filter((s) => s.id).length || 1} ca)
            </span>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 block">
              Xóa trong tháng {session.month_year} và không tự động khôi phục lại.
            </span>
          </div>
        </label>

        <label
          onClick={() => setDeleteScope('all')}
          className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
            deleteScope === 'all'
              ? 'bg-rose-500/10 border-rose-500/40 text-zinc-900 dark:text-white'
              : 'bg-zinc-50 dark:bg-white/[0.02] border-zinc-200 dark:border-white/[0.15] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          <input
            type="radio"
            name="editDeleteScope"
            checked={deleteScope === 'all'}
            onChange={() => setDeleteScope('all')}
            className="mt-0.5 accent-rose-500 cursor-pointer"
          />
          <div className="text-xs">
            <span className="font-semibold block text-zinc-900 dark:text-white">
              Xóa vĩnh viễn (tất cả các tháng)
            </span>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 block">
              Xóa hoàn toàn lịch này trên toàn hệ thống.
            </span>
          </div>
        </label>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          disabled={loading}
          onClick={onCancelDelete}
          className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-700 dark:text-zinc-300 text-xs font-medium rounded-xl cursor-pointer disabled:opacity-50 transition-colors"
        >
          Hủy
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={onConfirmDelete}
          className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50 transition-colors"
        >
          {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>{loading ? 'Đang xóa...' : 'Xóa'}</span>
        </button>
      </div>
    </div>
  </div>
)}
    </>
  );
};

export default SessionOverlapDeleteModals;
