import React from 'react';
import { X, Users, Copy, Check, Edit3, Trash2, Plus } from 'lucide-react';
import {
  ScheduleWorkSummary,
  Session,
  formatVND,
  formatDateVN,
  formatCleanTimeString,
  getEndTime
} from '@/lib/utils';

interface ScheduleDetailModalProps {
  schedule: ScheduleWorkSummary | null;
  selectedMonth: string;
  onClose: () => void;
  onSelectSession: (s: Session) => void;
  onOpenEditModal: () => void;
  onOpenDeleteScheduleModal?: () => void;
  onAddTemporarySession?: (schedule: ScheduleWorkSummary) => void;
  onRenameSchedule?: (oldName: string, newName: string) => Promise<void>;
  copiedId: string | null;
  handleCopyText: (text: string, id: string) => void;
}

export const ScheduleDetailModal: React.FC<ScheduleDetailModalProps> = ({
  schedule,
  selectedMonth,
  onClose,
  onSelectSession,
  onOpenEditModal,
  onOpenDeleteScheduleModal,
  onAddTemporarySession,
  onRenameSchedule,
  copiedId,
  handleCopyText,
}) => {
  const [isEditingName, setIsEditingName] = React.useState(false);
  const [draftName, setDraftName] = React.useState('');
  const [isSavingName, setIsSavingName] = React.useState(false);

  React.useEffect(() => {
    if (schedule) {
      setDraftName(schedule.name);
      setIsEditingName(false);
    }
  }, [schedule?.name]);

  if (!schedule) return null;

  const handleSaveInlineRename = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = draftName.trim();
    if (!trimmed || trimmed === schedule.name) {
      setIsEditingName(false);
      setDraftName(schedule.name);
      return;
    }
    if (!onRenameSchedule) {
      setIsEditingName(false);
      return;
    }
    setIsSavingName(true);
    try {
      await onRenameSchedule(schedule.name, trimmed);
      setIsEditingName(false);
    } finally {
      setIsSavingName(false);
    }
  };

  const handleOpenPrimaryScheduleEditor = () => {
    const targetSess =
      schedule.sessions.find((s) => (s.loai_hinh || s.loai_hinh_lich) !== 'tam_thoi') ||
      schedule.sessions[0];
    if (targetSess) {
      onSelectSession(targetSess);
      onOpenEditModal();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/85 transition-opacity cursor-pointer"
        onClick={onClose}
      />
      <div className="relative w-full max-w-2xl bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.22] rounded-2xl p-6 shadow-2xl z-10 max-h-[90vh] flex flex-col text-left animate-mac-dropdown">
        {/* Modal Header */}
        <div className="flex items-start justify-between pb-4 shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span
              className="h-3 w-3 rounded-full shrink-0"
              style={{ backgroundColor: schedule.color }}
            />
            <div className="min-w-0 flex-1">
              {isEditingName ? (
                <form onSubmit={handleSaveInlineRename} className="flex items-center gap-2 flex-wrap">
                  <input
                    type="text"
                    autoFocus
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setIsEditingName(false);
                        setDraftName(schedule.name);
                      }
                    }}
                    placeholder="Nhập tên lịch mới..."
                    className="px-3 py-1 bg-zinc-50 dark:bg-[#09090b] border border-indigo-500 rounded-lg text-sm font-semibold text-zinc-900 dark:text-white focus:outline-none min-w-[180px]"
                  />
                  <button
                    type="submit"
                    disabled={isSavingName || !draftName.trim()}
                    className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer transition-colors"
                  >
                    {isSavingName ? 'Đang lưu...' : 'Lưu'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingName(false);
                      setDraftName(schedule.name);
                    }}
                    className="px-2.5 py-1 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-700 dark:text-zinc-300 text-xs font-medium rounded-lg cursor-pointer transition-colors"
                  >
                    Hủy
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2 min-w-0">
                  <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100 truncate">
                    {schedule.name}
                  </h3>
                  {onRenameSchedule && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftName(schedule.name);
                        setIsEditingName(true);
                      }}
                      className="flex items-center gap-1 px-2 py-0.5 rounded-md hover:bg-zinc-100 dark:hover:bg-white/[0.08] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 text-[11px] font-medium transition-colors cursor-pointer shrink-0"
                      title="Đổi tên lịch trình"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>Đổi tên</span>
                    </button>
                  )}
                </div>
              )}
              <div className="flex items-center gap-3 mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                <span className={schedule.loai_hinh === 'tam_thoi' ? 'text-amber-600 dark:text-amber-400 font-medium' : 'text-indigo-600 dark:text-indigo-400 font-medium'}>
                  {schedule.loai_hinh === 'tam_thoi' ? 'Tạm thời' : 'Cố định'}
                </span>
                <span>{schedule.income_category}</span>
                <span className="text-zinc-800 dark:text-zinc-200 font-semibold tabular-nums">
                  {formatVND(schedule.price)}/ca
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {schedule.sessions.length > 0 && (
              <button
                type="button"
                onClick={handleOpenPrimaryScheduleEditor}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-200 text-xs font-medium rounded-xl cursor-pointer transition-colors select-none"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sửa lịch định kỳ</span>
                <span className="sm:hidden">Sửa</span>
              </button>
            )}
            {onAddTemporarySession && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAddTemporarySession(schedule);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl cursor-pointer transition-colors select-none"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Thêm buổi bù</span>
                <span className="sm:hidden">Buổi bù</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/10 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Unified 4-metric strip */}
        <div className="grid grid-cols-4 divide-x divide-zinc-200 dark:divide-white/[0.14] bg-zinc-50 dark:bg-[#0d0e12] border border-zinc-200 dark:border-white/[0.15] rounded-xl my-3 shrink-0 select-none text-center">
          <div className="py-2.5 px-2">
            <span className="text-[11px] font-medium text-zinc-500 block">Tổng số ca</span>
            <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mt-0.5 block tabular-nums">{schedule.totalShifts}</span>
          </div>
          <div className="py-2.5 px-2">
            <span className="text-[11px] font-medium text-zinc-500 block">Đã làm</span>
            <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block tabular-nums">{schedule.completedShifts}</span>
          </div>
          <div className="py-2.5 px-2">
            <span className="text-[11px] font-medium text-zinc-500 block">Chưa làm</span>
            <span className="text-sm font-bold text-amber-600 dark:text-amber-400 mt-0.5 block tabular-nums">{schedule.pendingShifts}</span>
          </div>
          <div className="py-2.5 px-2">
            <span className="text-[11px] font-medium text-zinc-500 block">Thực nhận</span>
            <span className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 mt-0.5 block tabular-nums truncate">{formatVND(schedule.earnedIncome)}</span>
          </div>
        </div>

        {/* Multi-Student Tuition Breakdown Section */}
        {schedule.student_breakdowns && schedule.student_breakdowns.length > 1 && (
          <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-white/[0.02] border border-zinc-200 dark:border-white/[0.18] space-y-2.5 shrink-0 my-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span className="text-xs font-semibold text-zinc-900 dark:text-white">
                  Học phí từng học sinh ({schedule.student_breakdowns.length} HS)
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  const lines = [
                    `BẢNG TỔNG KẾT HỌC PHÍ THÁNG ${selectedMonth}`,
                    `Lớp: ${schedule.name}`,
                    `Đơn giá: ${formatVND(schedule.price_per_student || 0)} / buổi / học sinh`,
                    `---------------------------------`,
                    ...schedule.student_breakdowns!.map((st, i) => {
                      const absentText = st.absentSessions > 0 ? ` (Nghỉ ${st.absentSessions} buổi: ${st.absentDates.map(d => formatDateVN(d)).join(', ')})` : '';
                      return `${i + 1}. ${st.name}: ${st.completedSessions} buổi${absentText} -> ${formatVND(st.totalFee)}`;
                    }),
                    `---------------------------------`,
                    `Tổng học phí cả lớp: ${formatVND(schedule.student_breakdowns!.reduce((sum, st) => sum + st.totalFee, 0))}`
                  ].join('\n');
                  handleCopyText(lines, 'copy_all_tuition');
                }}
                className="flex items-center gap-1.5 px-2.5 py-1 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 rounded-lg text-[11px] font-medium cursor-pointer transition-colors"
              >
                {copiedId === 'copy_all_tuition' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-600 dark:text-emerald-400">Đã sao chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Sao chép cả lớp</span>
                  </>
                )}
              </button>
            </div>

            <div className="divide-y divide-zinc-200 dark:divide-white/[0.14] bg-white dark:bg-[#0d0e12] rounded-lg border border-zinc-200 dark:border-white/[0.15]">
              {schedule.student_breakdowns.map((st, i) => {
                const studentId = `st_copy_${i}`;
                const isCopied = copiedId === studentId;
                return (
                  <div
                    key={i}
                    className="px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-zinc-900 dark:text-white truncate block">
                        {st.name}
                      </span>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] tabular-nums">
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {st.completedSessions}/{st.totalSessions} buổi
                        </span>
                        {st.absentSessions > 0 && (
                          <span className="text-amber-600 dark:text-amber-400">
                            Nghỉ {st.absentSessions}
                          </span>
                        )}
                        <span className="text-zinc-500">
                          ({formatVND(st.pricePerStudent)}/buổi)
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                        {formatVND(st.totalFee)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const msg = [
                            `THÔNG BÁO HỌC PHÍ THÁNG ${selectedMonth}`,
                            `- Lớp: ${schedule.name}`,
                            `- Học sinh: ${st.name}`,
                            `- Số buổi đã học: ${st.completedSessions}/${st.totalSessions} buổi${st.absentSessions > 0 ? ` (Nghỉ ${st.absentSessions} buổi: ${st.absentDates.map(d => formatDateVN(d)).join(', ')})` : ''}`,
                            `- Đơn giá: ${formatVND(st.pricePerStudent)} / buổi`,
                            `- Tổng học phí: ${formatVND(st.totalFee)}`
                          ].join('\n');
                          handleCopyText(msg, studentId);
                        }}
                        className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 text-[11px] font-medium cursor-pointer transition-colors"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                            <span className="text-emerald-600 dark:text-emerald-400">Đã chép</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Chép</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-zinc-200 dark:divide-white/[0.14] pr-1 my-2">
          {schedule.sessions.map((s, idx) => {
            const isDone = s.status === 'Đã làm' || s.status === 'Đã dạy';
            const isCancel = s.status === 'Hủy';
            return (
              <div
                key={s.id || `session-detail-${s.date}-${s.time}-${idx}`}
                onClick={() => {
                  onSelectSession(s);
                  onOpenEditModal();
                }}
                className="py-2.5 px-2 hover:bg-zinc-50 dark:hover:bg-white/[0.04] rounded-lg transition-colors cursor-pointer flex items-center justify-between gap-3 group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xs font-medium text-zinc-400 dark:text-zinc-500 w-5 text-center tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <span className={`text-xs font-semibold block group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors ${isDone ? 'text-zinc-700 dark:text-zinc-300' : 'text-zinc-900 dark:text-zinc-100'}`}>
                      {formatDateVN(s.date)}
                    </span>
                    <div className="flex items-center gap-3 mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 flex-wrap">
                      <span className="tabular-nums">{formatCleanTimeString(s.time)} - {getEndTime(formatCleanTimeString(s.time), s.duration)} ({s.duration}h)</span>
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200 tabular-nums">{formatVND(s.price)}</span>
                      {((s.student_count ?? 1) > 1 || (s.original_student_count ?? 1) > 1) && (
                        <span className={(s.student_count ?? 1) < (s.original_student_count ?? (s.student_count ?? 1)) ? 'text-amber-600 dark:text-amber-400 font-medium' : 'text-zinc-500 dark:text-zinc-400 font-medium'}>
                          {s.student_count}{(s.student_count ?? 1) < (s.original_student_count ?? (s.student_count ?? 1)) ? `/${s.original_student_count}` : ''} HS
                          {s.absent_students && s.absent_students.length > 0 && ` (vắng ${s.absent_students.join(', ')})`}
                        </span>
                      )}
                      {(s.loai_hinh === 'tam_thoi' || s.loai_hinh_lich === 'tam_thoi') && (
                        <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400">
                          Tạm thời
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-[11px] font-medium px-2 py-0.5 rounded-md ${
                    isDone
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      : isCancel
                      ? 'bg-zinc-100 dark:bg-white/[0.06] text-zinc-500 line-through'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                  }`}>
                    {s.status}
                  </span>
                  <Edit3 className="h-3.5 w-3.5 text-zinc-400 group-hover:text-zinc-700 dark:text-zinc-500 dark:group-hover:text-zinc-200 transition-colors" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div className="pt-4 border-t border-zinc-200 dark:border-white/[0.15] flex flex-wrap justify-between items-center gap-3 shrink-0">
          {onOpenDeleteScheduleModal && (
            <button
              type="button"
              onClick={onOpenDeleteScheduleModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 font-medium text-xs transition-colors cursor-pointer shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Xóa lịch trình</span>
            </button>
          )}

          <button
            onClick={onClose}
            className="ml-auto px-4 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.08] dark:hover:bg-white/[0.12] text-zinc-800 dark:text-zinc-100 font-semibold text-xs transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

export default ScheduleDetailModal;
