import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  ChevronDown, 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  Plus, 
  RefreshCw, 
  AlertCircle,
  BarChart3,
  Trash2,
  FileSpreadsheet,
} from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { 
  Session, 
  ScheduleWorkSummary, 
  StudentTuitionBreakdown,
  trunc1Dec, 
  getStudentColor, 
} from '@/lib/utils';
import CalendarMonthView from '@/components/CalendarMonthView';
import CalendarWeekView from '@/components/CalendarWeekView';
import { ScheduleHeader } from './ScheduleHeader';
import { ScheduleStatsView } from './ScheduleStatsView';
import { ScheduleDetailModal } from './ScheduleDetailModal';
import { DeleteScheduleModal } from './DeleteScheduleModal';

export interface ScheduleTabProps {
  currentUser: {
    role: 'admin' | 'teacher' | 'user';
    teacherName: string;
  };
  totalSessions: number;
  completedSessions: number;
  earnedIncome: number;
  projectedIncome: number;
  teachers: string[];
  activeTeacherName: string;
  setActiveTeacherName: (name: string) => void;
  selectedMonth: string;
  setSelectedMonth: (val: string) => void;
  currentView: 'month' | 'week' | 'stats';
  setCurrentView: (view: 'month' | 'week' | 'stats') => void;
  loading: boolean;
  sessions: Session[];
  setAddModalOpen: (open: boolean) => void;
  setSelectedSession: (session: Session | null) => void;
  setEditModalOpen: (open: boolean) => void;
  onAddSessionOnDate?: (dateStr: string) => void;
  onDeleteSchedule?: (jobName: string, scope: 'month' | 'all') => Promise<void>;
  onDeleteSingleSession?: (sessionId: string) => Promise<void>;
  onRenameSchedule?: (oldName: string, newName: string) => Promise<void>;
  onAddTemporarySession?: (schedule: ScheduleWorkSummary) => void;
  trashCount?: number;
  onOpenTrash?: () => void;
}

export default function ScheduleTab({
  currentUser,
  totalSessions,
  completedSessions,
  earnedIncome,
  projectedIncome,
  teachers,
  activeTeacherName,
  setActiveTeacherName,
  selectedMonth,
  setSelectedMonth,
  currentView,
  setCurrentView,
  loading,
  sessions,
  setAddModalOpen,
  setSelectedSession,
  setEditModalOpen,
  onAddSessionOnDate,
  onDeleteSchedule,
  onDeleteSingleSession,
  onRenameSchedule,
  onAddTemporarySession,
  trashCount,
  onOpenTrash
}: ScheduleTabProps) {
  const { showToast } = useToast();
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => new Date().getFullYear());
  const [selectedDetailSchedule, setSelectedDetailSchedule] = useState<ScheduleWorkSummary | null>(null);
  const [showDeleteScheduleModal, setShowDeleteScheduleModal] = useState(false);
  const [deleteScheduleScope, setDeleteScheduleScope] = useState<'month' | 'all'>('month');
  const [isDeletingSchedule, setIsDeletingSchedule] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportIncludeStudents, setExportIncludeStudents] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [exportMenuOpen]);

  const handleCopyText = (text: string, id: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleConfirmDeleteSchedule = async () => {
    if (!selectedDetailSchedule || !onDeleteSchedule) return;
    setIsDeletingSchedule(true);
    try {
      await onDeleteSchedule(selectedDetailSchedule.name, deleteScheduleScope);
      setShowDeleteScheduleModal(false);
      setSelectedDetailSchedule(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsDeletingSchedule(false);
    }
  };

  // Group and compute statistics for each work schedule (lịch làm)
  const schedulesSummary = useMemo<ScheduleWorkSummary[]>(() => {
    if (!sessions || sessions.length === 0) return [];

    const groupsMap = new Map<string, Session[]>();
    sessions.forEach((s) => {
      const name = (s.job_name || s.student_name || 'Công việc').trim();
      if (!groupsMap.has(name)) {
        groupsMap.set(name, []);
      }
      groupsMap.get(name)!.push(s);
    });

    const weekdayOrder: Record<string, number> = {
      'Thứ 2': 1,
      'Thứ 3': 2,
      'Thứ 4': 3,
      'Thứ 5': 4,
      'Thứ 6': 5,
      'Thứ 7': 6,
      'Chủ Nhật': 7,
    };

    const results: ScheduleWorkSummary[] = [];

    groupsMap.forEach((sessList, name) => {
      const sortedSessions = [...sessList].sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return (a.time || '').localeCompare(b.time || '');
      });

      const sample = sortedSessions.find(s => (s.loai_hinh || s.loai_hinh_lich) === 'co_dinh') || sortedSessions[0];
      const color = sample.color || getStudentColor(name);
      const hasCoDinh = sortedSessions.some(s => (s.loai_hinh || s.loai_hinh_lich) === 'co_dinh');
      const loai_hinh = (hasCoDinh ? 'co_dinh' : (sample.loai_hinh || sample.loai_hinh_lich || 'co_dinh')) as 'co_dinh' | 'tam_thoi';
      const income_category = sample.income_category || sample.category || 'Giáo dục';
      const price = Number(sample.price) || 0;
      const duration = Number(sample.duration) || 2;
      const time = sample.time || '18:00';
      const student_count = sample.student_count || 1;
      const price_per_student = sample.price_per_student || (student_count > 0 ? Math.round(price / student_count) : price);

      const uniqueDays = Array.from(new Set(sortedSessions.map((s) => s.day_of_week).filter(Boolean)));
      uniqueDays.sort((a, b) => (weekdayOrder[a] || 99) - (weekdayOrder[b] || 99));

      const totalShifts = sortedSessions.length;
      let completedShifts = 0;
      let pendingShifts = 0;
      let cancelledShifts = 0;
      let earnedInc = 0;
      let projectedInc = 0;

      sortedSessions.forEach((s) => {
        const isCompleted = s.status === 'Đã làm' || s.status === 'Đã dạy';
        const isPending = s.status === 'Chưa làm' || s.status === 'Chưa dạy';
        const isCancelled = s.status === 'Hủy';
        const p = Number(s.price) || 0;

        if (isCompleted) {
          completedShifts++;
          earnedInc += p;
        } else if (isPending) {
          pendingShifts++;
        } else if (isCancelled) {
          cancelledShifts++;
        }

        if (!isCancelled) {
          projectedInc += p;
        }
      });

      const completionRate = totalShifts > 0 ? (completedShifts / totalShifts) * 100 : 0;

      let classStudentNames: string[] = sample.student_names || [];
      if (classStudentNames.length === 0 && (sample.original_student_count || student_count) > 1) {
        const count = sample.original_student_count || student_count;
        classStudentNames = Array.from({ length: count }, (_, i) => `Học sinh ${i + 1}`);
      }

      const studentBreakdowns: StudentTuitionBreakdown[] = [];
      if (classStudentNames.length > 0) {
        classStudentNames.forEach((sName) => {
          let sTotal = 0;
          let sCompleted = 0;
          let sAbsent = 0;
          const sAbsentDates: string[] = [];

          sortedSessions.forEach((s) => {
            const isSessionCompleted = s.status === 'Đã làm' || s.status === 'Đã dạy';
            sTotal++;

            const isAbsent = (s.absent_students && s.absent_students.includes(sName)) || 
              (s.present_students && !s.present_students.includes(sName) && s.present_students.length > 0);

            if (isAbsent) {
              sAbsent++;
              sAbsentDates.push(s.date);
            } else if (isSessionCompleted) {
              sCompleted++;
            }
          });

          const pPerStudent = sample.price_per_student || (student_count > 0 ? Math.round(price / student_count) : price);
          const sFee = sCompleted * pPerStudent;

          studentBreakdowns.push({
            name: sName,
            totalSessions: sTotal,
            completedSessions: sCompleted,
            absentSessions: sAbsent,
            pricePerStudent: pPerStudent,
            totalFee: sFee,
            absentDates: sAbsentDates,
          });
        });
      }

      results.push({
        id: name,
        name,
        color,
        loai_hinh,
        income_category,
        price,
        duration,
        time,
        daysOfWeek: uniqueDays,
        totalShifts,
        completedShifts,
        pendingShifts,
        cancelledShifts,
        completionRate,
        earnedIncome: earnedInc,
        projectedIncome: projectedInc,
        student_count,
        price_per_student,
        student_names: classStudentNames,
        student_breakdowns: studentBreakdowns,
        sessions: sortedSessions,
      });
    });

    return results.sort((a, b) => b.totalShifts - a.totalShifts || a.name.localeCompare(b.name));
  }, [sessions]);

  // Keep detail modal live-synced with schedulesSummary even when a schedule is renamed or sessions change
  const activeDetailSchedule = useMemo<ScheduleWorkSummary | null>(() => {
    if (!selectedDetailSchedule) return null;
    const byName = schedulesSummary.find(
      (s) => s.name.trim().toLowerCase() === selectedDetailSchedule.name.trim().toLowerCase()
    );
    if (byName) return byName;

    const oldIds = new Set(selectedDetailSchedule.sessions.map((s) => s.id).filter(Boolean));
    if (oldIds.size > 0) {
      const bySessionOverlap = schedulesSummary.find((s) =>
        s.sessions.some((sess) => sess.id && oldIds.has(sess.id))
      );
      if (bySessionOverlap) return bySessionOverlap;
    }
    return null;
  }, [selectedDetailSchedule, schedulesSummary]);

  const handleConfirmDeleteScheduleLive = async () => {
    const targetSched = activeDetailSchedule || selectedDetailSchedule;
    if (!targetSched || !onDeleteSchedule) return;
    setIsDeletingSchedule(true);
    try {
      await onDeleteSchedule(targetSched.name, deleteScheduleScope);
      setShowDeleteScheduleModal(false);
      setSelectedDetailSchedule(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsDeletingSchedule(false);
    }
  };

  const handleExportScheduleExcel = async (includeStudentsOverride?: boolean) => {
    if (isExportingExcel || sessions.length === 0) return;
    const includeStudents = includeStudentsOverride ?? exportIncludeStudents;
    setExportMenuOpen(false);
    setIsExportingExcel(true);
    try {
      const res = await fetch('/api/schedule/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selectedMonth,
          teacherName: activeTeacherName || currentUser.teacherName,
          schedules: schedulesSummary,
          sessions,
          includeStudents,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || `Xuất Excel thất bại (HTTP ${res.status})`);
      }

      const blob = await res.blob();
      const disposition = res.headers.get('Content-Disposition') || '';
      const fileMatch = disposition.match(/filename="?([^"]+)"?/i);
      const filename = fileMatch?.[1] || `Lich_Day_${selectedMonth}.xlsx`;

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      showToast(`Đã xuất ${schedulesSummary.length + 1} sheet lịch trình ra file Excel.`, 'success');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Lỗi khi xuất file Excel.';
      console.error('Export schedule Excel error:', err);
      showToast(message, 'error');
    } finally {
      setIsExportingExcel(false);
    }
  };

  return (
    <div className="space-y-6 animate-mac-dropdown">
      {/* Scheduler Header & KPI Cards */}
      <ScheduleHeader
        totalSessions={totalSessions}
        completedSessions={completedSessions}
        earnedIncome={earnedIncome}
        projectedIncome={projectedIncome}
        teachers={teachers}
        activeTeacherName={activeTeacherName}
        setActiveTeacherName={setActiveTeacherName}
        schedulesCount={schedulesSummary.length}
      />

      {/* Main Content View with 3-Way Sliding Pill Indicator */}
      <section className="flex-grow flex flex-col min-h-[480px]">
        {/* Toolbar & View Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 select-none shrink-0">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-200">
            {currentView === 'stats' ? 'Thống kê theo lớp' : 'Lịch dạy'}
          </h3>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Add Session Button */}
            <button
              onClick={() => setAddModalOpen(true)}
              className="flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer select-none"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Thêm lịch</span>
            </button>

            {/* Export Schedule to Excel Split Button */}
            <div className="relative flex items-center" ref={exportMenuRef}>
              <button
                type="button"
                onClick={() => handleExportScheduleExcel()}
                disabled={isExportingExcel || sessions.length === 0}
                className="flex items-center justify-center gap-1.5 pl-3 pr-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-semibold text-xs rounded-l-xl border border-emerald-200 dark:border-emerald-500/30 transition-colors cursor-pointer select-none disabled:opacity-45 disabled:cursor-not-allowed"
                title={sessions.length === 0 ? 'Chưa có lịch trình trong tháng để xuất' : 'Xuất toàn bộ lịch trình ra Excel (1 sheet Tổng hợp + mỗi lớp 1 sheet)'}
              >
                {isExportingExcel ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                )}
                <span>{isExportingExcel ? 'Đang xuất...' : 'Xuất Excel'}</span>
              </button>
              <button
                type="button"
                onClick={() => setExportMenuOpen((o) => !o)}
                disabled={isExportingExcel || sessions.length === 0}
                aria-label="Tùy chọn xuất Excel"
                title="Tùy chọn cột xuất Excel"
                className="flex items-center justify-center px-1.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 rounded-r-xl border border-l-0 border-emerald-200 dark:border-emerald-500/30 transition-colors cursor-pointer select-none disabled:opacity-45 disabled:cursor-not-allowed self-stretch"
              >
                <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-150 ${exportMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {exportMenuOpen && (
                <div className="absolute top-full mt-1.5 right-0 z-[200] w-60 bg-white dark:bg-[#14151a] border border-zinc-200 dark:border-white/[0.22] rounded-xl shadow-2xl p-3 animate-mac-dropdown origin-top-right text-left space-y-2.5">
                  <label className="flex items-center gap-2.5 cursor-pointer text-xs font-medium text-zinc-700 dark:text-zinc-200 select-none">
                    <input
                      type="checkbox"
                      checked={exportIncludeStudents}
                      onChange={(e) => setExportIncludeStudents(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-zinc-300 dark:border-white/[0.25] accent-emerald-600 cursor-pointer"
                    />
                    <span>Hiển thị cột Học sinh</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleExportScheduleExcel(exportIncludeStudents)}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    <span>Xuất file Excel</span>
                  </button>
                </div>
              )}
            </div>

            {/* Trash / Recently Deleted Button */}
            {onOpenTrash && (
              <button
                type="button"
                onClick={onOpenTrash}
                className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white hover:bg-zinc-100 dark:bg-[#111216] dark:hover:bg-[#191b22] text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white font-medium text-xs rounded-xl border border-zinc-200 dark:border-white/[0.18] transition-colors cursor-pointer select-none"
                title="Mục đã xóa trong 30 ngày"
              >
                <Trash2 className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                <span>Thùng rác</span>
                {typeof trashCount === 'number' && trashCount > 0 && (
                  <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    ({trashCount})
                  </span>
                )}
              </button>
            )}

            {/* Month Selector dropdown */}
            <div className="relative" data-picker>
              <button
                onClick={() => { setMonthPickerOpen(o => !o); setPickerYear(parseInt(selectedMonth.split('-')[0])); }}
                className="flex items-center gap-2 bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] hover:border-zinc-300 dark:hover:border-white/[0.34] text-zinc-900 dark:text-zinc-100 text-xs font-medium rounded-xl px-3 py-1.5 cursor-pointer transition-colors"
              >
                <CalendarIcon className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
                <span className="font-semibold">
                  {(() => { const [y, m] = selectedMonth.split('-'); return ['Tháng 1','Tháng 2','Tháng 3','Tháng 4','Tháng 5','Tháng 6','Tháng 7','Tháng 8','Tháng 9','Tháng 10','Tháng 11','Tháng 12'][parseInt(m)-1]+' '+y; })()}
                </span>
                <ChevronDown className={`h-3.5 w-3.5 text-zinc-500 transition-transform duration-200 ${monthPickerOpen ? 'rotate-180' : ''}`}/>
              </button>
              {monthPickerOpen && (
                <div className="absolute top-full mt-1.5 right-0 z-[200] w-60 bg-white dark:bg-[#14151a] border border-zinc-200 dark:border-white/[0.22] rounded-xl shadow-2xl p-3 animate-mac-dropdown origin-top-right">
                  <div className="flex items-center justify-between mb-2">
                    <button onClick={() => setPickerYear(y => y-1)} className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/[0.06] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"><ChevronLeft className="h-4 w-4"/></button>
                    <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">{pickerYear}</span>
                    <button onClick={() => setPickerYear(y => y+1)} className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/[0.06] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"><ChevronRight className="h-4 w-4"/></button>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {['Th.1','Th.2','Th.3','Th.4','Th.5','Th.6','Th.7','Th.8','Th.9','Th.10','Th.11','Th.12'].map((mn, i) => {
                      const val = `${pickerYear}-${String(i+1).padStart(2,'0')}`;
                      const isActive = val === selectedMonth;
                      return (
                        <button
                          key={mn}
                          onClick={() => { setSelectedMonth(val); setMonthPickerOpen(false); }}
                          className={`py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                            isActive ? 'bg-indigo-600 text-white font-semibold' : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.06] hover:text-zinc-900 dark:hover:text-white'
                          }`}
                        >
                          {mn}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 3-Way Sliding Pill Indicator Segmented Control (Rule #7) */}
            <div className="relative flex bg-zinc-200/70 dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] p-1 rounded-xl text-xs shrink-0 font-medium select-none min-w-[250px]">
              <div
                className="absolute top-1 bottom-1 rounded-lg bg-white shadow-sm dark:bg-[#27272a] dark:shadow-none transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] pointer-events-none"
                style={{
                  left: currentView === 'month' ? '4px' : currentView === 'week' ? 'calc( (100% / 3) * 1 + 1px )' : 'calc( (100% / 3) * 2 + 1px )',
                  width: 'calc( (100% / 3) - 4px )',
                }}
              />
              <button
                onClick={() => setCurrentView('month')}
                className={`flex-1 relative z-10 py-1 px-2.5 text-center transition-colors cursor-pointer text-xs ${
                  currentView === 'month' ? 'text-zinc-900 dark:text-white font-semibold' : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                Tháng
              </button>
              <button
                onClick={() => setCurrentView('week')}
                className={`flex-1 relative z-10 py-1 px-2.5 text-center transition-colors cursor-pointer text-xs ${
                  currentView === 'week' ? 'text-zinc-900 dark:text-white font-semibold' : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                Tuần
              </button>
              <button
                onClick={() => setCurrentView('stats')}
                className={`flex-1 relative z-10 py-1 px-2.5 text-center transition-colors cursor-pointer text-xs ${
                  currentView === 'stats' ? 'text-zinc-900 dark:text-white font-semibold' : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                Thống kê
              </button>
            </div>
          </div>
        </div>

        {/* Clean Inline Quick Shift Chips (Month & Week views) */}
        {currentView !== 'stats' && schedulesSummary.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-3 custom-scrollbar mb-1 select-none">
            {schedulesSummary.map((item) => (
              <button
                key={item.id}
                onClick={() => setSelectedDetailSchedule(item)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-50 dark:bg-[#111216] dark:hover:bg-[#191b22] border border-zinc-200 dark:border-white/[0.18] transition-colors text-xs shrink-0 cursor-pointer"
                style={{ borderLeftColor: item.color, borderLeftWidth: '3px' }}
                title="Xem chi tiết lịch"
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {item.name}
                </span>
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {item.completedShifts}/{item.totalShifts}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Content Area */}
        {loading ? (
          <div className="flex flex-col items-center justify-center p-16 text-zinc-500 dark:text-zinc-400 gap-3 min-h-[380px] bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-2xl">
            <RefreshCw className="h-6 w-6 text-indigo-600 dark:text-indigo-400 animate-spin" />
            <span className="font-medium text-xs text-zinc-500 dark:text-zinc-400">Đang tải...</span>
          </div>
        ) : sessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center min-h-[380px] bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-2xl">
            <AlertCircle className="h-8 w-8 text-zinc-400 dark:text-zinc-600 mb-3" />
            <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
              Chưa có lịch nào trong tháng {selectedMonth}
            </h3>
          </div>
        ) : currentView === 'stats' ? (
          <ScheduleStatsView
            schedulesSummary={schedulesSummary}
            selectedMonth={selectedMonth}
            onSelectDetailSchedule={setSelectedDetailSchedule}
            onSelectSession={setSelectedSession}
            onOpenEditModal={() => setEditModalOpen(true)}
            onAddTemporarySession={onAddTemporarySession}
          />
        ) : (
          /* CALENDAR MONTH & WEEK VIEWS */
          <div className="grid grid-cols-1 grid-rows-1 w-full flex-grow overflow-hidden">
            <div 
              className={`col-start-1 row-start-1 transition-all duration-300 ease-out ${
                currentView === 'month' 
                  ? 'opacity-100 scale-100 z-10 pointer-events-auto' 
                  : 'opacity-0 scale-[0.98] z-0 pointer-events-none'
              }`}
            >
              <CalendarMonthView
                selectedMonth={selectedMonth}
                sessions={sessions}
                onSessionClick={(id) => {
                  const sess = sessions.find((s) => s.id === id);
                  if (sess) {
                    setSelectedSession(sess);
                    setEditModalOpen(true);
                  }
                }}
                onAddSessionOnDate={onAddSessionOnDate}
              />
            </div>

            <div 
              className={`col-start-1 row-start-1 transition-all duration-300 ease-out ${
                currentView === 'week' 
                  ? 'opacity-100 scale-100 z-10 pointer-events-auto' 
                  : 'opacity-0 scale-[0.98] z-0 pointer-events-none'
              }`}
            >
              <CalendarWeekView
                selectedMonth={selectedMonth}
                sessions={sessions}
                onSessionClick={(id) => {
                  const sess = sessions.find((s) => s.id === id);
                  if (sess) {
                    setSelectedSession(sess);
                    setEditModalOpen(true);
                  }
                }}
                onAddSessionOnDate={onAddSessionOnDate}
              />
            </div>
          </div>
        )}
      </section>

      {/* DETAIL MODAL: Work Schedule Session Breakdown */}
      <ScheduleDetailModal
        schedule={activeDetailSchedule}
        selectedMonth={selectedMonth}
        onClose={() => setSelectedDetailSchedule(null)}
        onSelectSession={(s) => {
          setSelectedSession(s);
          setEditModalOpen(true);
        }}
        onOpenEditModal={() => setEditModalOpen(true)}
        onOpenDeleteScheduleModal={() => {
          setDeleteScheduleScope('month');
          setShowDeleteScheduleModal(true);
        }}
        onAddTemporarySession={onAddTemporarySession}
        onRenameSchedule={onRenameSchedule}
        copiedId={copiedId}
        handleCopyText={handleCopyText}
      />

      {/* DELETE CONFIRMATION MODAL */}
      <DeleteScheduleModal
        isOpen={showDeleteScheduleModal}
        schedule={activeDetailSchedule}
        selectedMonth={selectedMonth}
        scope={deleteScheduleScope}
        setScope={setDeleteScheduleScope}
        isDeleting={isDeletingSchedule}
        onClose={() => setShowDeleteScheduleModal(false)}
        onConfirm={handleConfirmDeleteScheduleLive}
      />
    </div>
  );
}
