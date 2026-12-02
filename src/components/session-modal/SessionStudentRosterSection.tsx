import React from 'react';
import { Users } from 'lucide-react';
import { formatDateVN, formatVND, formatNumberDots } from '@/lib/utils';

interface SessionStudentRosterSectionProps {
  originalStudentCount: number;
  studentCount: number;
  studentNames: string[];
  presentStudents: string[];
  absentStudents: string[];
  pricePerStudent: string;
  price: string;
  sessionDate: string;
  onOriginalCountChange: (count: number) => void;
  onPricePerStudentChange: (val: string) => void;
  onStudentNameIndexChange: (index: number, name: string) => void;
  onQuickReduceStudent: () => void;
  onQuickResetStudent: () => void;
  onToggleStudentAttendance: (studentName: string) => void;
  onStudentCountChange: (count: number) => void;
}

export const SessionStudentRosterSection: React.FC<SessionStudentRosterSectionProps> = ({
  originalStudentCount,
  studentCount,
  studentNames,
  presentStudents,
  absentStudents,
  pricePerStudent,
  price,
  sessionDate,
  onOriginalCountChange,
  onPricePerStudentChange,
  onStudentNameIndexChange,
  onQuickReduceStudent,
  onQuickResetStudent,
  onToggleStudentAttendance,
  onStudentCountChange,
}) => {
  return (
    <div className="space-y-4 pt-2">
      <div className="p-4 bg-zinc-50 dark:bg-white/[0.02] rounded-xl border border-zinc-200 dark:border-white/[0.18] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-indigo-400" />
            <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              Sĩ số & Học phí
            </span>
          </div>
          {studentCount < originalStudentCount && (
            <span className="text-[11px] font-medium px-2 py-0.5 bg-amber-500/15 text-amber-300 rounded-full">
              Giảm {originalStudentCount - studentCount} HS
            </span>
          )}
        </div>

        {/* Class base configs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Sĩ số lớp
            </label>
            <input
              type="number"
              min={1}
              value={originalStudentCount}
              onChange={(e) => onOriginalCountChange(parseInt(e.target.value) || 1)}
              className="w-full px-3 py-2 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-xl text-xs font-medium text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Học phí / 1 HS (đ)
            </label>
            <input
              type="text"
              value={pricePerStudent ? formatNumberDots(pricePerStudent) : ''}
              onChange={(e) => onPricePerStudentChange(e.target.value)}
              placeholder="VD: 100.000"
              className="w-full px-3 py-2 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-xl text-xs font-medium text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500 tabular-nums"
            />
          </div>
        </div>

        {/* Editable Student Names in Class */}
        {originalStudentCount > 1 && (
          <div className="space-y-2">
            <span className="text-xs font-medium text-indigo-300 block">
              Danh sách học sinh ({originalStudentCount} HS)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {Array.from({ length: originalStudentCount }).map((_, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <span className="text-[11px] text-zinc-500 w-5 text-center tabular-nums">{idx + 1}</span>
                  <input
                    type="text"
                    value={studentNames[idx] || ''}
                    onChange={(e) => onStudentNameIndexChange(idx, e.target.value)}
                    placeholder={`Học sinh ${idx + 1}`}
                    className="flex-1 px-2.5 py-1.5 bg-white dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-lg text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500 font-medium"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Attendance for this session */}
        <div className="space-y-3 pt-1">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Điểm danh ({formatDateVN(sessionDate)})
            </span>
            
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onQuickReduceStudent}
                disabled={studentCount <= 0}
                className="px-2 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 rounded-lg text-[11px] font-medium cursor-pointer disabled:opacity-40 transition-colors"
                title="Giảm 1 học sinh vắng mặt"
              >
                -1 HS (Vắng)
              </button>
              {studentCount !== originalStudentCount && (
                <button
                  type="button"
                  onClick={onQuickResetStudent}
                  className="px-2 py-1 bg-zinc-200/70 hover:bg-zinc-300/70 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-700 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white rounded-lg text-[11px] font-medium cursor-pointer transition-colors"
                  title="Khôi phục cả lớp"
                >
                  Đầy đủ ({originalStudentCount} HS)
                </button>
              )}
            </div>
          </div>

          {originalStudentCount > 1 && studentNames.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {studentNames.map((sName, idx) => {
                const isPresent = presentStudents.includes(sName);
                return (
                  <div
                    key={idx}
                    onClick={() => onToggleStudentAttendance(sName)}
                    className={`p-2 rounded-lg border cursor-pointer transition-colors flex items-center justify-between select-none ${
                      isPresent
                        ? 'bg-emerald-500/15 dark:bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-white'
                        : 'bg-rose-500/15 dark:bg-rose-500/10 border-rose-500/30 text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={isPresent}
                        onChange={() => {}}
                        className="h-4 w-4 rounded accent-emerald-500 cursor-pointer pointer-events-none"
                      />
                      <span className={`text-xs font-medium truncate ${isPresent ? 'text-zinc-900 dark:text-white' : 'text-zinc-400 line-through'}`}>
                        {sName}
                      </span>
                    </div>
                    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                      isPresent
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-rose-500/15 text-rose-300'
                    }`}>
                      {isPresent ? 'Có mặt' : 'Vắng'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-3 pt-1">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onStudentCountChange(studentCount - 1)}
                className="w-8 h-8 rounded-lg bg-zinc-200/70 hover:bg-zinc-300/70 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] font-semibold text-sm flex items-center justify-center cursor-pointer transition-colors text-zinc-800 dark:text-white"
              >
                -
              </button>
              <div className="px-3 py-1.5 min-w-[60px] text-center font-semibold text-xs bg-white dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-lg text-zinc-900 dark:text-white tabular-nums">
                {studentCount} HS
              </div>
              <button
                type="button"
                onClick={() => onStudentCountChange(studentCount + 1)}
                className="w-8 h-8 rounded-lg bg-zinc-200/70 hover:bg-zinc-300/70 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] font-semibold text-sm flex items-center justify-center cursor-pointer transition-colors text-zinc-800 dark:text-white"
              >
                +
              </button>
            </div>

            <div className="flex-1 text-right tabular-nums">
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block">Học phí ca này</span>
              <span className="text-sm font-semibold text-emerald-400">
                {formatVND(Number(price) || 0)}
              </span>
            </div>
          </div>

          {studentCount < originalStudentCount && (
            <div className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 p-2 rounded-lg tabular-nums">
              Giảm {originalStudentCount - studentCount} HS ({absentStudents.join(', ') || 'Vắng mặt'}): {studentCount} HS x {formatVND(Number(pricePerStudent) || 0)} = {formatVND(Number(price) || 0)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SessionStudentRosterSection;
