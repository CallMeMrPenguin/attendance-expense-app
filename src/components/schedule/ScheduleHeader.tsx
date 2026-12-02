import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  Coins,
  Users,
  ChevronDown,
  Check,
} from 'lucide-react';
import { formatVND, trunc1Dec } from '@/lib/utils';

interface ScheduleHeaderProps {
  totalSessions: number;
  completedSessions: number;
  earnedIncome: number;
  projectedIncome: number;
  teachers: string[];
  activeTeacherName: string;
  setActiveTeacherName: (name: string) => void;
  schedulesCount: number;
}

export const ScheduleHeader: React.FC<ScheduleHeaderProps> = ({
  totalSessions,
  completedSessions,
  earnedIncome,
  projectedIncome,
  teachers,
  activeTeacherName,
  setActiveTeacherName,
  schedulesCount,
}) => {
  const [heroTeacherDropOpen, setHeroTeacherDropOpen] = useState(false);

  return (
    <>
      {/* Scheduler Header */}
      <section className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-left">
        <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 leading-none">
          Lịch trình
        </h1>

        {/* 2-User View Segmented Control (Rule #7) */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0" data-picker>
          {teachers.length > 0 && (() => {
            const mainTeachers = teachers.filter(t => t === 'ADMIN' || t === 'Phạm Thị Thu Trang');
            const displayList = mainTeachers.length >= 2 ? mainTeachers : teachers.slice(0, 2);
            const otherTeachers = teachers.filter(t => !displayList.includes(t));
            const activeIdx = displayList.indexOf(activeTeacherName);
            const selectedIdx = activeIdx >= 0 ? activeIdx : 0;
            const N = displayList.length;

            return (
              <div className="flex items-center gap-2 select-none">
                <div className="relative flex bg-zinc-200/70 dark:bg-[#111216] p-1 rounded-xl border border-zinc-200 dark:border-white/[0.18] text-xs shrink-0 font-medium select-none min-w-[240px]">
                  <div
                    className="absolute top-1 bottom-1 rounded-lg bg-white shadow-sm dark:bg-[#27272a] dark:shadow-none transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] pointer-events-none"
                    style={{
                      left: selectedIdx === 0 ? '4px' : `calc( (100% / ${N}) * ${selectedIdx} + 1px )`,
                      width: `calc( (100% / ${N}) - 4px )`,
                    }}
                  />
                  {displayList.map((t) => {
                    const isActive = t === activeTeacherName;
                    const label = t === 'ADMIN' ? 'Hưng (Admin)' : (t === 'Phạm Thị Thu Trang' ? 'Thu Trang' : t);
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          setActiveTeacherName(t);
                          if (typeof window !== 'undefined') {
                            localStorage.setItem('preferred_schedule_teacher', t);
                          }
                        }}
                        className={`flex-1 relative z-10 py-1.5 px-3 text-center transition-colors cursor-pointer text-xs truncate ${
                          isActive ? 'text-zinc-900 dark:text-white font-semibold' : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 font-medium'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {otherTeachers.length > 0 && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setHeroTeacherDropOpen(o => !o)}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                        otherTeachers.includes(activeTeacherName)
                          ? 'bg-indigo-600/15 border-indigo-500/40 text-indigo-700 dark:text-indigo-300'
                          : 'bg-white dark:bg-[#111216] border-zinc-200 dark:border-white/[0.18] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                      }`}
                      title="Giáo viên khác"
                    >
                      <Users className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                      <span>{otherTeachers.includes(activeTeacherName) ? activeTeacherName : 'Khác'}</span>
                      <ChevronDown className={`h-3 w-3 text-zinc-500 transition-transform ${heroTeacherDropOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {heroTeacherDropOpen && (
                      <div className="absolute top-full mt-1.5 right-0 z-[200] min-w-[160px] bg-white dark:bg-[#14151a] border border-zinc-200 dark:border-white/[0.22] rounded-xl shadow-2xl overflow-hidden animate-mac-dropdown origin-top-right p-1">
                        {otherTeachers.map(t => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => {
                              setActiveTeacherName(t);
                              setHeroTeacherDropOpen(false);
                              if (typeof window !== 'undefined') {
                                localStorage.setItem('preferred_schedule_teacher', t);
                              }
                            }}
                            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer ${
                              t === activeTeacherName ? 'bg-indigo-600 text-white' : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] hover:text-zinc-900 dark:hover:text-white'
                            }`}
                          >
                            {t === activeTeacherName && <Check className="h-3 w-3 shrink-0" />}
                            <span className={t === activeTeacherName ? '' : 'ml-5'}>{t}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </section>

      {/* 3 Clean KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
        <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Tổng số buổi</span>
            <CalendarIcon className="h-4 w-4 text-zinc-400 dark:text-zinc-500 shrink-0" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight tabular-nums leading-none">
              {totalSessions}
            </span>
            <span className="text-xs font-medium text-zinc-500">
              {schedulesCount} lớp
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Đã hoàn thành</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400/80 shrink-0" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight tabular-nums leading-none">
              {completedSessions}
            </span>
            {totalSessions > 0 && (
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
                {trunc1Dec((completedSessions / totalSessions) * 100)}%
              </span>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Thực nhận</span>
            <Coins className="h-4 w-4 text-zinc-400 dark:text-zinc-500 shrink-0" />
          </div>
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight tabular-nums leading-none">
              {formatVND(earnedIncome)}
            </span>
            <span className="text-xs font-medium text-zinc-500 tabular-nums">
              Dự kiến {formatVND(projectedIncome)}
            </span>
          </div>
        </div>
      </section>
    </>
  );
};

export default ScheduleHeader;
