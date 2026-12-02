import React, { useState, useMemo, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon } from 'lucide-react';
import { DAYS, getEndTime, formatCleanTimeString, getStudentColor, Session } from '@/lib/utils';
import { getPremiumVioletStyle } from './CalendarMonthView';
import { useTheme } from '@/context/ThemeContext';

interface CalendarWeekViewProps {
  selectedMonth?: string; // "YYYY-MM"
  sessions: Session[];
  onSessionClick: (id: string) => void;
  onAddSessionOnDate?: (dateStr: string) => void;
}

interface WeekDayInfo {
  dayName: string;
  dateStr: string; // "YYYY-MM-DD"
  displayDate: string; // "DD/MM"
  isToday: boolean;
  isCurrentMonth: boolean;
}

interface WeekInfo {
  index: number;
  label: string;
  rangeText: string;
  days: WeekDayInfo[];
}

export default function CalendarWeekView({
  selectedMonth,
  sessions,
  onSessionClick,
  onAddSessionOnDate,
}: CalendarWeekViewProps) {
  const { isDark } = useTheme();
  const headerRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    if (bodyRef.current && headerRef.current) {
      headerRef.current.scrollLeft = bodyRef.current.scrollLeft;
    }
  };

  // Determine active year and month
  const { year, month } = useMemo(() => {
    if (selectedMonth && /^\d{4}-\d{2}$/.test(selectedMonth)) {
      const [y, m] = selectedMonth.split('-').map(Number);
      return { year: y, month: m };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  }, [selectedMonth]);

  // Today string "YYYY-MM-DD"
  const todayStr = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, []);

  // Compute all weeks in the selected month
  const weeks = useMemo<WeekInfo[]>(() => {
    const firstDayOfMonth = new Date(year, month - 1, 1);
    const lastDayOfMonth = new Date(year, month, 0);

    // Monday of the week containing the 1st of the month
    // In JS: 0=Sun, 1=Mon, ..., 6=Sat
    const fDay = firstDayOfMonth.getDay();
    const mondayOffset = fDay === 0 ? -6 : 1 - fDay;
    const firstMonday = new Date(year, month - 1, 1 + mondayOffset);

    const weekList: WeekInfo[] = [];
    let curMonday = new Date(firstMonday);
    let wIdx = 0;

    while (curMonday <= lastDayOfMonth || wIdx === 0) {
      const days: WeekDayInfo[] = [];

      for (let i = 0; i < 7; i++) {
        const d = new Date(curMonday.getFullYear(), curMonday.getMonth(), curMonday.getDate() + i);
        const yStr = d.getFullYear();
        const mStr = String(d.getMonth() + 1).padStart(2, '0');
        const dStr = String(d.getDate()).padStart(2, '0');
        const dateStr = `${yStr}-${mStr}-${dStr}`;
        const displayDate = `${dStr}/${mStr}`;
        const isToday = dateStr === todayStr;
        const isCurrentMonth = d.getMonth() + 1 === month && d.getFullYear() === year;

        days.push({
          dayName: DAYS[i],
          dateStr,
          displayDate,
          isToday,
          isCurrentMonth,
        });
      }

      const startDay = days[0].displayDate;
      const endDay = days[6].displayDate;

      weekList.push({
        index: wIdx,
        label: `Tuần ${wIdx + 1}`,
        rangeText: `${startDay} - ${endDay}`,
        days,
      });

      wIdx++;
      curMonday = new Date(curMonday.getFullYear(), curMonday.getMonth(), curMonday.getDate() + 7);
      if (wIdx >= 6) break; // safety break
    }

    return weekList;
  }, [year, month, todayStr]);

  // Find initial week index (week containing today if in selected month, else 0)
  const defaultWeekIndex = useMemo(() => {
    const todayWeekIdx = weeks.findIndex((w) => w.days.some((d) => d.dateStr === todayStr));
    return todayWeekIdx >= 0 ? todayWeekIdx : 0;
  }, [weeks, todayStr]);

  const [activeWeekIndex, setActiveWeekIndex] = useState(defaultWeekIndex);

  // Sync active week when month changes
  useEffect(() => {
    setActiveWeekIndex(defaultWeekIndex);
  }, [defaultWeekIndex]);

  const currentWeek = weeks[activeWeekIndex] || weeks[0];

  // Sessions for the current week only
  const currentWeekDates = useMemo(() => {
    return new Set((currentWeek?.days || []).map((d) => d.dateStr));
  }, [currentWeek]);

  const weekSessions = useMemo(() => {
    return sessions.filter((s) => s.date && currentWeekDates.has(s.date));
  }, [sessions, currentWeekDates]);

  // Extract time slots from sessions of this week, supplemented by month sessions or sensible defaults
  const timeSlots = useMemo(() => {
    const weekTimes = new Set(weekSessions.map((s) => formatCleanTimeString(s.time)));
    if (weekTimes.size === 0) {
      // Check if any month sessions exist
      const monthTimes = sessions.map((s) => formatCleanTimeString(s.time));
      monthTimes.forEach((t) => weekTimes.add(t));
    }
    // Fallback standard slots if no sessions exist
    if (weekTimes.size === 0) {
      return ['08:00', '10:00', '14:00', '16:00', '18:00', '19:30'];
    }
    return Array.from(weekTimes).sort();
  }, [weekSessions, sessions]);

  const handlePrevWeek = () => {
    if (activeWeekIndex > 0) {
      setActiveWeekIndex((prev) => prev - 1);
    }
  };

  const handleNextWeek = () => {
    if (activeWeekIndex < weeks.length - 1) {
      setActiveWeekIndex((prev) => prev + 1);
    }
  };

  const hasTodayInMonth = weeks.some((w) => w.days.some((d) => d.dateStr === todayStr));

  return (
    <div className="w-full space-y-3">
      {/* Week Navigation & Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-xl p-2 px-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrevWeek}
            disabled={activeWeekIndex === 0}
            className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/[0.06] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            title="Tuần trước"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 px-1.5 tabular-nums">
            {currentWeek?.label} ({currentWeek?.rangeText})
          </span>

          <button
            type="button"
            onClick={handleNextWeek}
            disabled={activeWeekIndex === weeks.length - 1}
            className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/[0.06] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            title="Tuần sau"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Center: Week Pills Segmented Control (Rule 7) */}
        {weeks.length > 1 && (
          <div className="relative flex bg-zinc-100 dark:bg-[#09090b] p-1 rounded-xl border border-zinc-200 dark:border-white/[0.18] text-xs shrink-0 font-medium select-none min-w-[240px] sm:min-w-[300px]">
            <div
              className="absolute top-1 bottom-1 rounded-lg bg-white shadow-sm dark:bg-[#27272a] dark:shadow-none transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] pointer-events-none"
              style={{
                left: activeWeekIndex === 0 ? '4px' : `calc( (100% / ${weeks.length}) * ${activeWeekIndex} + 1px )`,
                width: `calc( (100% / ${weeks.length}) - 4px )`,
              }}
            />
            {weeks.map((w, idx) => {
              const isActive = idx === activeWeekIndex;
              return (
                <button
                  key={w.label}
                  type="button"
                  onClick={() => setActiveWeekIndex(idx)}
                  className={`flex-1 relative z-10 py-1 text-center transition-colors cursor-pointer text-xs ${
                    isActive ? 'text-zinc-900 dark:text-white font-semibold' : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {w.label}
                </button>
              );
            })}
          </div>
        )}

        {hasTodayInMonth && (
          <button
            type="button"
            onClick={() => setActiveWeekIndex(defaultWeekIndex)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              activeWeekIndex === defaultWeekIndex
                ? 'bg-indigo-600 text-white font-semibold'
                : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.05] dark:hover:bg-white/[0.09] text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <CalendarIcon className="h-3.5 w-3.5" />
            <span>Tuần này</span>
          </button>
        )}
      </div>

      {/* Main Week Calendar Grid */}
      <div className="w-full rounded-2xl overflow-hidden border border-zinc-200 dark:border-white/[0.18] relative select-none bg-white dark:bg-[#111216]">
        {/* Header Scroll Container */}
        <div ref={headerRef} className="w-full overflow-hidden bg-zinc-50 dark:bg-[#15161b] border-b border-zinc-200 dark:border-white/[0.18]">
          <div className="min-w-[1000px] grid grid-cols-[90px_repeat(7,_minmax(0,_1fr))] select-none">
            <div className="py-3 px-2 flex items-center justify-center gap-1 text-xs font-semibold text-zinc-600 dark:text-zinc-400 border-r border-zinc-200 dark:border-white/[0.15]">
              Giờ
            </div>
            {(currentWeek?.days || []).map((dayInfo, idx) => {
              const isWeekend = idx === 5 || idx === 6;
              const cellIsToday = dayInfo.isToday;
              return (
                <div
                  key={dayInfo.dateStr}
                  className={`py-3 text-center text-xs flex flex-col items-center justify-center gap-0.5 border-r border-zinc-200 dark:border-white/[0.15] last:border-r-0 transition-colors ${
                    cellIsToday
                      ? 'bg-indigo-500/10 text-zinc-900 dark:text-white font-semibold'
                      : `${isWeekend ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-700 dark:text-zinc-300'} font-medium`
                  }`}
                >
                  <span>{dayInfo.dayName}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      cellIsToday
                        ? 'text-indigo-600 dark:text-indigo-400 font-semibold'
                        : dayInfo.isCurrentMonth
                        ? 'text-zinc-500 dark:text-zinc-400'
                        : 'text-zinc-400 dark:text-zinc-600'
                    }`}
                  >
                    {dayInfo.displayDate}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Body Scroll Container */}
        <div ref={bodyRef} onScroll={handleScroll} className="w-full overflow-auto max-h-[620px] bg-zinc-50 dark:bg-[#0d0e12] custom-scrollbar">
          <div className="min-w-[1000px] relative bg-zinc-50 dark:bg-[#0d0e12]">
            <div className="divide-y divide-zinc-200 dark:divide-white/[0.16] bg-white dark:bg-[#111216]">
              {timeSlots.map((slot) => {
                return (
                  <div
                    key={slot}
                    className="grid grid-cols-[90px_repeat(7,_minmax(0,_1fr))] min-h-[96px]"
                  >
                    <div className="px-2 flex items-center justify-center font-semibold text-xs text-zinc-600 dark:text-zinc-300 bg-zinc-50 dark:bg-[#0d0e12] border-r border-zinc-200 dark:border-white/[0.18] select-none tabular-nums">
                      {slot}
                    </div>

                    {(currentWeek?.days || []).map((dayInfo) => {
                      const cellIsToday = dayInfo.isToday;
                      const slotSessions = weekSessions.filter(
                        (s) => s.date === dayInfo.dateStr && formatCleanTimeString(s.time) === slot
                      );

                      return (
                        <div
                          key={`${slot}-${dayInfo.dateStr}`}
                          className={`p-2 flex flex-col gap-1.5 overflow-y-auto max-h-[155px] custom-scrollbar transition-colors relative group/cell border-r border-zinc-200 dark:border-white/[0.18] last:border-r-0 ${
                            cellIsToday
                              ? 'bg-indigo-50/40 dark:bg-indigo-600/[0.06]'
                              : 'bg-white hover:bg-zinc-50 dark:bg-[#111216] dark:hover:bg-[#16181e]'
                          }`}
                        >
                          {slotSessions.length > 0 ? (
                            slotSessions.map((s) => {
                              const startTime = formatCleanTimeString(s.time);
                              const endTime = getEndTime(startTime, s.duration);
                              const jobName = s.job_name || s.student_name || '';
                              const vStyle = getPremiumVioletStyle(s.time, s.status, s.color || getStudentColor(jobName), isDark);
                              const isDone = s.status === 'Đã làm' || s.status === 'Đã dạy';
                              const isCancel = s.status === 'Hủy';

                              return (
                                <div
                                  key={s.id || `session-${s.date}-${s.time}`}
                                  onClick={() => onSessionClick(s.id)}
                                  className="session-event-card flex flex-col justify-between px-2.5 py-2 rounded-lg cursor-pointer transition-all border overflow-hidden shrink-0 hover:brightness-95 dark:hover:brightness-110"
                                  style={{
                                    backgroundColor: vStyle.bg,
                                    borderTopColor: vStyle.border,
                                    borderRightColor: vStyle.border,
                                    borderBottomColor: vStyle.border,
                                    borderLeftColor: vStyle.accent,
                                    borderLeftWidth: '3.5px',
                                  }}
                                >
                                  <div className="flex items-center justify-between gap-1.5">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span
                                        className="h-2 w-2 rounded-full shrink-0"
                                        style={{ backgroundColor: vStyle.dot }}
                                      />
                                      <h4
                                        className={`text-xs font-semibold truncate leading-tight text-left ${
                                          isCancel ? 'line-through decoration-rose-500/60' : ''
                                        }`}
                                        style={{ color: vStyle.titleColor }}
                                      >
                                        {jobName}
                                      </h4>
                                    </div>
                                    {(s.student_count ?? 1) < (s.original_student_count ?? (s.student_count ?? 1)) ? (
                                      <span className="text-[9px] font-semibold text-amber-600 dark:text-amber-300 shrink-0 tabular-nums">
                                        {s.student_count}/{s.original_student_count}
                                      </span>
                                    ) : (s.student_count ?? 1) > 1 ? (
                                      <span className="text-[9px] font-medium text-zinc-600 dark:text-zinc-300 shrink-0 tabular-nums">
                                        {s.student_count} HS
                                      </span>
                                    ) : null}
                                  </div>

                                  <div className="flex items-center justify-between mt-1 text-[10px] tabular-nums">
                                    <span className="font-medium" style={{ color: vStyle.color }}>
                                      {startTime}-{endTime}
                                    </span>
                                    <span className={
                                      isDone
                                        ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 px-1.5 py-0.2 rounded font-semibold'
                                        : isCancel
                                        ? 'text-rose-600 dark:text-rose-300 bg-rose-500/15 px-1.5 py-0.2 rounded font-semibold'
                                        : 'text-amber-700 dark:text-amber-300 font-semibold'
                                    }>
                                      {isDone ? 'Xong' : isCancel ? 'Hủy' : 'Chờ'}
                                    </span>
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            onAddSessionOnDate && (
                              <button
                                type="button"
                                onClick={() => onAddSessionOnDate(dayInfo.dateStr)}
                                className="w-full h-full min-h-[52px] flex items-center justify-center rounded-lg opacity-0 group-hover/cell:opacity-100 hover:bg-zinc-100 dark:hover:bg-white/[0.04] border border-dashed border-zinc-300 dark:border-white/[0.22] text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200 transition-all cursor-pointer"
                                title={`Thêm ca dạy ngày ${dayInfo.displayDate}`}
                              >
                                <Plus className="h-4 w-4" />
                              </button>
                            )
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
