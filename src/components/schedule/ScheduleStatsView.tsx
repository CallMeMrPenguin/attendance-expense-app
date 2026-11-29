import React, { useMemo } from 'react';
import { Clock, Eye, Plus } from 'lucide-react';
import { 
  formatVND, 
  Session, 
  ScheduleWorkSummary, 
  trunc1Dec, 
  formatDateVN, 
  getEndTime, 
  formatCleanTimeString 
} from '@/lib/utils';
import { DataTable } from '@/components/DataTable';
import { ColumnDef } from '@tanstack/react-table';

interface ScheduleStatsViewProps {
  schedulesSummary: ScheduleWorkSummary[];
  selectedMonth: string;
  onSelectDetailSchedule: (schedule: ScheduleWorkSummary) => void;
  onSelectSession: (session: Session) => void;
  onOpenEditModal: () => void;
  onAddTemporarySession?: (schedule: ScheduleWorkSummary) => void;
}

export function ScheduleStatsView({
  schedulesSummary,
  selectedMonth,
  onSelectDetailSchedule,
  onSelectSession,
  onOpenEditModal,
  onAddTemporarySession,
}: ScheduleStatsViewProps) {
  // Define columns for TanStack DataTable
  const columns = useMemo<ColumnDef<ScheduleWorkSummary>[]>(() => [
    {
      accessorKey: 'name',
      header: 'Lịch Làm / Công Việc',
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="flex items-center gap-3">
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: item.color }}
            />
            <div className="flex flex-col min-w-0">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100 text-xs truncate">{item.name}</span>
              <div className="flex items-center gap-2 mt-0.5">
                <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                  item.loai_hinh === 'tam_thoi'
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                }`}>
                  {item.loai_hinh === 'tam_thoi' ? 'Tạm thời' : 'Cố định'}
                </span>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                  {item.income_category}
                </span>
              </div>
            </div>
          </div>
        );
      },
    },
    {
      id: 'daysOfWeek',
      accessorFn: (row) => `${row.daysOfWeek.join(', ')} (${formatCleanTimeString(row.time)} - ${row.duration}h/ca)`,
      header: 'Lịch / Khung Giờ',
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap gap-1">
              {item.daysOfWeek.map((day) => (
                <span
                  key={day}
                  className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-white/[0.06] text-[10px] font-medium text-zinc-700 dark:text-zinc-200"
                >
                  {day}
                </span>
              ))}
            </div>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
              {formatCleanTimeString(item.time)} ({item.duration}h/ca)
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: 'price',
      header: () => <div className="text-right">Học Phí / Ca</div>,
      cell: ({ row, getValue }) => {
        const item = row.original;
        const count = item.student_count ?? 1;
        return (
          <div className="text-right">
            <div className="font-semibold text-xs text-zinc-900 dark:text-zinc-100 tabular-nums">
              {formatVND(getValue<number>())}
            </div>
            {count > 1 && (
              <div className="text-[10px] text-indigo-600 dark:text-indigo-400 font-medium tabular-nums">
                {count} HS ({formatVND(item.price_per_student || 0)}/HS)
              </div>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'totalShifts',
      header: () => <div className="text-center">Tổng Ca</div>,
      cell: ({ getValue }) => (
        <div className="text-center tabular-nums">
          <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-200">
            {getValue<number>()} ca
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'completedShifts',
      header: () => <div className="text-center">Đã Làm</div>,
      cell: ({ getValue }) => (
        <div className="text-center tabular-nums">
          <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold text-xs">
            {getValue<number>()} ca
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'pendingShifts',
      header: () => <div className="text-center">Chưa Làm</div>,
      cell: ({ getValue }) => (
        <div className="text-center tabular-nums">
          <span className="inline-block px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold text-xs">
            {getValue<number>()} ca
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'cancelledShifts',
      header: () => <div className="text-center">Đã Hủy</div>,
      cell: ({ getValue }) => {
        const val = getValue<number>();
        return (
          <div className="text-center tabular-nums">
            <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-semibold ${
              val > 0
                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                : 'text-zinc-400 dark:text-zinc-500'
            }`}>
              {val}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: 'completionRate',
      header: 'Tiến Độ',
      cell: ({ row }) => {
        const item = row.original;
        const rate = item.completionRate;
        return (
          <div className="flex flex-col gap-1.5 min-w-[120px]">
            <div className="flex justify-between items-center text-[11px] font-medium tabular-nums">
              <span className="text-emerald-600 dark:text-emerald-400">{trunc1Dec(rate)}%</span>
              <span className="text-zinc-500 dark:text-zinc-400">{item.completedShifts}/{item.totalShifts}</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, rate))}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'earnedIncome',
      header: () => <div className="text-right">Thực Nhận</div>,
      cell: ({ getValue }) => (
        <div className="text-right font-semibold text-xs text-emerald-600 dark:text-emerald-400 tabular-nums">
          {formatVND(getValue<number>())}
        </div>
      ),
    },
    {
      accessorKey: 'projectedIncome',
      header: () => <div className="text-right">Dự Kiến Tổng</div>,
      cell: ({ getValue }) => (
        <div className="text-right font-semibold text-xs text-zinc-900 dark:text-zinc-200 tabular-nums">
          {formatVND(getValue<number>())}
        </div>
      ),
    },
    {
      id: 'actions',
      header: () => <div className="text-center">Thao Tác</div>,
      enableSorting: false,
      enableGlobalFilter: false,
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="flex items-center justify-center gap-1.5">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onSelectDetailSchedule(item);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-200 hover:text-zinc-950 dark:hover:text-white border border-zinc-200 dark:border-white/[0.08] text-[11px] font-medium transition-colors cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Xem ca</span>
            </button>
            {onAddTemporarySession && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onAddTemporarySession(item);
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-medium transition-colors cursor-pointer"
                title="Thêm 1 buổi tạm thời / học bù"
              >
                <Plus className="h-3.5 w-3.5 text-white" />
                <span>Buổi bù</span>
              </button>
            )}
          </div>
        );
      },
    },
  ], [onSelectDetailSchedule, onAddTemporarySession]);

  return (
    <div className="space-y-6">
      {/* Visual Schedule Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {schedulesSummary.map((item) => (
          <div
            key={item.id}
            className="bg-white dark:bg-[#111216] rounded-2xl p-5 border border-zinc-200 dark:border-white/[0.08] hover:border-zinc-300 dark:hover:border-white/[0.18] transition-colors flex flex-col justify-between gap-4 text-left"
            style={{ borderLeftColor: item.color, borderLeftWidth: '3.5px' }}
          >
            {/* Card Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate leading-tight">
                    {item.name}
                  </h4>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                      item.loai_hinh === 'tam_thoi'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                    }`}>
                      {item.loai_hinh === 'tam_thoi' ? 'Tạm thời' : 'Cố định'}
                    </span>
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                      {item.income_category}
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0 tabular-nums">
                <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 block">
                  {formatVND(item.price)}
                </span>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block">
                  {item.duration}h / ca{(item.student_count ?? 1) > 1 ? ` (${item.student_count} HS)` : ''}
                </span>
              </div>
            </div>

            {/* Timing & Weekday Rhythm */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-700 dark:text-zinc-300">
              <Clock className="h-3.5 w-3.5 text-zinc-400 shrink-0 mr-0.5" />
              <span className="font-medium text-zinc-800 dark:text-zinc-200 mr-1.5 tabular-nums">
                {formatCleanTimeString(item.time)}
              </span>
              <div className="flex flex-wrap gap-1">
                {item.daysOfWeek.map((d) => (
                  <span
                    key={d}
                    className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-white/[0.06] text-[10px] font-medium text-zinc-700 dark:text-zinc-200"
                  >
                    {d}
                  </span>
                ))}
              </div>
            </div>

            {/* Shift Breakdown Strip */}
            <div className="grid grid-cols-4 divide-x divide-zinc-200 dark:divide-white/[0.06] rounded-xl bg-zinc-50 dark:bg-white/[0.03] py-2 text-center select-none tabular-nums">
              <div className="flex flex-col items-center px-1">
                <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">Tổng</span>
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">{item.totalShifts}</span>
              </div>
              <div className="flex flex-col items-center px-1">
                <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">Đã làm</span>
                <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">{item.completedShifts}</span>
              </div>
              <div className="flex flex-col items-center px-1">
                <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">Chưa làm</span>
                <span className="text-sm font-semibold text-amber-600 dark:text-amber-400 mt-0.5">{item.pendingShifts}</span>
              </div>
              <div className="flex flex-col items-center px-1">
                <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">Hủy</span>
                <span className={`text-sm font-semibold mt-0.5 ${
                  item.cancelledShifts > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-400 dark:text-zinc-500'
                }`}>{item.cancelledShifts}</span>
              </div>
            </div>

            {/* Completion Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[11px] font-medium select-none tabular-nums">
                <span className="text-zinc-500 dark:text-zinc-400">Tiến độ</span>
                <span className="text-emerald-600 dark:text-emerald-400">{trunc1Dec(item.completionRate)}% ({item.completedShifts}/{item.totalShifts} ca)</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(0, item.completionRate))}%` }}
                />
              </div>
            </div>

            {/* Financial Summary & Action Button */}
            <div className="pt-1 flex items-center justify-between gap-2">
              <div className="text-left tabular-nums">
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block">Thực nhận / Dự kiến</span>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  {formatVND(item.earnedIncome)}
                </span>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 ml-1">
                  / {formatVND(item.projectedIncome)}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => onSelectDetailSchedule(item)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-200 hover:text-zinc-950 dark:hover:text-white border border-zinc-200 dark:border-white/[0.08] text-[11px] font-medium transition-colors cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Chi tiết ({item.totalShifts})</span>
                </button>
                {onAddTemporarySession && (
                  <button
                    onClick={() => onAddTemporarySession(item)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-medium transition-colors cursor-pointer"
                    title="Thêm 1 buổi tạm thời / học bù"
                  >
                    <Plus className="h-3.5 w-3.5 text-white" />
                    <span>Buổi bù</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Comprehensive TanStack DataTable Mode (Rule #17) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between select-none">
          <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-200">
            Bảng thống kê số ca & doanh thu
          </h4>
        </div>

        <DataTable<ScheduleWorkSummary>
          data={schedulesSummary}
          columns={columns}
          pageSize={20}
          showPagination={true}
          enableGlobalSearch={true}
          enableColumnVisibility={true}
          enableMultiSort={true}
          enableExport={true}
          searchPlaceholder="Tìm lịch làm việc..."
          exportFilename={`thong_ke_ca_${selectedMonth}`}
          emptyMessage="Không có dữ liệu lịch làm nào trong tháng."
          enableRowExpansion={true}
          renderSubComponent={({ row }) => {
            const item = row.original;
            return (
              <div className="p-4 bg-white dark:bg-[#111216] rounded-xl border border-zinc-200 dark:border-white/[0.08] space-y-3 text-left">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100 text-xs">
                      {item.name} — Tháng {selectedMonth}
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {item.completedShifts}/{item.totalShifts} ca ({trunc1Dec(item.completionRate)}%)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                  {item.sessions.map((s, sIdx) => {
                    const isDone = s.status === 'Đã làm' || s.status === 'Đã dạy';
                    const isCancel = s.status === 'Hủy';
                    const isReduced = (s.student_count ?? 1) < (s.original_student_count ?? (s.student_count ?? 1));
                    return (
                      <div
                        key={s.id || `session-grid-${s.date}-${s.time}-${sIdx}`}
                        onClick={() => {
                          onSelectSession(s);
                          onOpenEditModal();
                        }}
                        className="p-2.5 rounded-lg bg-zinc-50 hover:bg-zinc-100 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] border border-zinc-200 dark:border-white/[0.08] transition-colors cursor-pointer flex flex-col justify-between gap-1.5"
                        style={{ borderLeftColor: item.color, borderLeftWidth: '3px' }}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[11px] font-semibold truncate text-zinc-900 dark:text-zinc-100">
                              {formatDateVN(s.date)}
                            </span>
                            {(s.student_count ?? 1) > 1 && !isReduced && (
                              <span className="text-[10px] font-medium px-1.5 rounded shrink-0 bg-zinc-200 dark:bg-white/[0.08] text-zinc-700 dark:text-zinc-200">
                                {s.student_count} HS
                              </span>
                            )}
                            {isReduced && (
                              <span className="text-[10px] font-medium px-1.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 shrink-0" title={`Giảm ${(s.original_student_count || 0) - (s.student_count || 0)} học sinh vắng mặt`}>
                                {s.student_count}/{s.original_student_count} HS
                              </span>
                            )}
                          </div>
                          <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded shrink-0 ${
                            isDone
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : isCancel
                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}>
                            {s.status}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                          <span>{formatCleanTimeString(s.time)} - {getEndTime(formatCleanTimeString(s.time), s.duration)}</span>
                          <span className={`font-semibold ${isReduced ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-800 dark:text-zinc-200'}`}>{formatVND(s.price)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          }}
        />
      </div>
    </div>
  );
}
