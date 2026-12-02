import React from 'react';
import { DAYS, getEndTime, formatCleanTimeString, getStudentColor, Session } from '@/lib/utils';
import { useTheme } from '@/context/ThemeContext';
import { Plus } from 'lucide-react';

interface CalendarMonthViewProps {
  selectedMonth: string; // "YYYY-MM"
  sessions: Session[];
  onSessionClick: (id: string) => void;
  onAddSessionOnDate?: (dateStr: string) => void;
}

// Helper to convert hex to HSL colors for dynamic, themed lighting effects
function hexToHSL(hex: string) {
  // Guard against null/undefined/empty values
  if (!hex || typeof hex !== 'string') {
    hex = '#7b61ff';
  }
  // Remove '#' if present
  hex = hex.replace(/^#/, '');


  // Parse r, g, b
  let r = parseInt(hex.substring(0, 2), 16) / 255;
  let g = parseInt(hex.substring(2, 4), 16) / 255;
  let b = parseInt(hex.substring(4, 6), 16) / 255;

  let max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;

  if (max !== min) {
    let d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100)
  };
}

// Design helper to generate high-contrast, color-distinct styles for Dark & Light modes
export function getPremiumVioletStyle(timeStr: string, status: string, hexColor: string = '#6366f1', isDark: boolean = true) {
  const { h: hue, s: initialSat } = hexToHSL(hexColor);
  const sat = Math.min(82, Math.max(58, initialSat));
  const isDone = status === 'Đã dạy' || status === 'Đã làm';
  const isCancel = status === 'Hủy';

  if (isCancel) {
    return isDark
      ? {
          bg: 'rgba(244, 63, 94, 0.09)',
          border: 'rgba(244, 63, 94, 0.38)',
          accent: '#f43f5e',
          dot: '#fb7185',
          color: '#a1a1aa',
          titleColor: '#d4d4d8',
        }
      : {
          bg: 'rgba(244, 63, 94, 0.07)',
          border: 'rgba(225, 29, 72, 0.25)',
          accent: '#e11d48',
          dot: '#e11d48',
          color: '#71717a',
          titleColor: '#52525b',
        };
  }

  if (isDark) {
    if (isDone) {
      return {
        bg: `hsla(${hue}, ${sat}%, 48%, 0.18)`,
        border: `hsla(${hue}, ${sat}%, 64%, 0.48)`,
        accent: `hsl(${hue}, ${sat}%, 66%)`,
        dot: `hsl(${hue}, ${sat}%, 70%)`,
        color: '#e4e4e7',
        titleColor: '#ffffff',
      };
    }

    return {
      bg: `hsla(${hue}, ${sat}%, 52%, 0.24)`,
      border: `hsla(${hue}, ${sat}%, 66%, 0.60)`,
      accent: `hsl(${hue}, ${sat}%, 70%)`,
      dot: `hsl(${hue}, ${sat}%, 74%)`,
      color: `hsl(${hue}, 82%, 86%)`,
      titleColor: '#ffffff',
    };
  }

  // Light Mode: crisp vibrant pastel cards with strong accent border & high-contrast ink text
  if (isDone) {
    return {
      bg: `hsl(${hue}, ${Math.min(78, Math.max(52, sat))}%, 94%)`,
      border: `hsla(${hue}, ${sat}%, 42%, 0.26)`,
      accent: `hsl(${hue}, ${sat}%, 46%)`,
      dot: `hsl(${hue}, ${sat}%, 46%)`,
      color: '#3f3f46',
      titleColor: '#09090b',
    };
  }

  return {
    bg: `hsl(${hue}, ${Math.min(86, Math.max(60, sat))}%, 91%)`,
    border: `hsla(${hue}, ${sat}%, 42%, 0.36)`,
    accent: `hsl(${hue}, ${sat}%, 44%)`,
    dot: `hsl(${hue}, ${sat}%, 44%)`,
    color: `hsl(${hue}, 65%, 28%)`,
    titleColor: '#09090b',
  };
}

export default function CalendarMonthView({
  selectedMonth,
  sessions,
  onSessionClick,
  onAddSessionOnDate,
}: CalendarMonthViewProps) {
  const { isDark } = useTheme();
  const [year, month] = selectedMonth.split('-').map(Number);
  const headerRef = React.useRef<HTMLDivElement>(null);
  const bodyRef = React.useRef<HTMLDivElement>(null);
  const [contextMenu, setContextMenu] = React.useState<{
    x: number;
    y: number;
    dateStr: string;
  } | null>(null);

  React.useEffect(() => {
    const handleCloseMenu = () => setContextMenu(null);
    window.addEventListener('click', handleCloseMenu);
    return () => window.removeEventListener('click', handleCloseMenu);
  }, []);

  const handleContextMenu = (e: React.MouseEvent, dateStr: string) => {
    e.preventDefault();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      dateStr,
    });
  };

  const handleScroll = () => {
    if (bodyRef.current && headerRef.current) {
      headerRef.current.scrollLeft = bodyRef.current.scrollLeft;
    }
  };

  if (!year || !month) return null;

  const firstDay = new Date(year, month - 1, 1);
  const totalDays = new Date(year, month, 0).getDate();
  const firstDayOfWeek = firstDay.getDay();
  
  const startOffset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;
  const totalCells = Math.ceil((startOffset + totalDays) / 7) * 7;

  const today = new Date();
  const isToday = (dayNum: number) => {
    return (
      today.getFullYear() === year &&
      today.getMonth() + 1 === month &&
      today.getDate() === dayNum
    );
  };

  const cells = [];
  for (let i = 0; i < totalCells; i++) {
    const dayNum = i - startOffset + 1;
    cells.push({
      index: i,
      dayNum,
      inMonth: dayNum > 0 && dayNum <= totalDays,
      isWeekend: i % 7 === 5 || i % 7 === 6,
    });
  }

  const timeToMinutes = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + (m || 0);
  };

  return (
    <div className="w-full rounded-2xl overflow-hidden border border-zinc-200 dark:border-white/[0.18] relative select-none bg-white dark:bg-[#111216]">
      {/* 1. Header Scroll Container (Horizontal only, no scrollbar shown) */}
      <div ref={headerRef} className="w-full overflow-hidden bg-zinc-50 dark:bg-[#15161b] border-b border-zinc-200 dark:border-white/[0.18]">
        <div className="min-w-[1000px] grid grid-cols-7 divide-x divide-zinc-200 dark:divide-white/[0.15] select-none">
          {DAYS.map((day, idx) => {
            const isWeekend = idx === 5 || idx === 6;
            return (
              <div
                key={day}
                className={`py-3 text-center text-xs font-semibold ${
                  isWeekend ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-600 dark:text-zinc-300'
                }`}
              >
                {day}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Body Scroll Container (Vertical and Horizontal scrollable) */}
      <div ref={bodyRef} onScroll={handleScroll} className="w-full overflow-auto max-h-[620px] bg-zinc-100 dark:bg-[#0d0e12]">
        <div className="min-w-[1000px] relative">
          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-[1px] bg-zinc-200 dark:bg-white/[0.18]">
            {cells.map((cell) => {
              if (!cell.inMonth) {
                return (
                  <div
                    key={`empty-${cell.index}`}
                    className="bg-zinc-50 dark:bg-[#0d0e12] min-h-[150px]"
                  />
                );
              }

              const dayNum = cell.dayNum;
              const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

              const daySessions = sessions
                .filter((s) => s.date === dateStr)
                .sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));

              const cellIsToday = isToday(dayNum);

              return (
                <div
                  key={`day-${dayNum}`}
                  onContextMenu={(e) => handleContextMenu(e, dateStr)}
                  className={`min-h-[155px] p-2.5 transition-colors flex flex-col gap-1.5 relative ${
                    cellIsToday
                      ? 'bg-indigo-50/60 dark:bg-[#161822] ring-1 ring-inset ring-indigo-500/70 z-10'
                      : 'bg-white hover:bg-zinc-50 dark:bg-[#111216] dark:hover:bg-[#16181e]'
                  }`}
                >
                  {/* Day Number */}
                  <div className="flex justify-between items-center shrink-0 select-none">
                    <span
                      className={`text-xs font-semibold rounded-full flex items-center justify-center h-6 w-6 tabular-nums ${
                        cellIsToday
                          ? 'bg-indigo-600 text-white'
                          : 'text-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      {dayNum}
                    </span>
                    {daySessions.length > 0 && (
                      <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
                        {daySessions.length}
                      </span>
                    )}
                  </div>

                  {/* Day Session Cards */}
                  <div className="flex-grow flex flex-col gap-1.5">
                    {daySessions.map((s, sIdx) => {
                      const startTime = formatCleanTimeString(s.time);
                      const endTime = getEndTime(startTime, s.duration);
                      const vStyle = getPremiumVioletStyle(s.time, s.status, s.color || getStudentColor(s.student_name), isDark);
                      const isDone = s.status === 'Đã làm' || s.status === 'Đã dạy';
                      const isCancel = s.status === 'Hủy';

                      return (
                        <div
                          key={s.id || `session-${dateStr}-${s.time}-${sIdx}`}
                          onClick={() => onSessionClick(s.id)}
                          className="session-event-card flex flex-col justify-center px-2.5 py-2 rounded-lg cursor-pointer transition-all border overflow-hidden hover:brightness-95 dark:hover:brightness-110"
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
                                {s.job_name || s.student_name}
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

                          <div className="flex items-center justify-between gap-1.5 mt-1 text-[10px] tabular-nums">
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
                          {s.absent_students && s.absent_students.length > 0 && (
                            <span className="text-[9px] text-amber-600 dark:text-amber-300 font-medium truncate mt-0.5 text-left">
                              Vắng {s.absent_students.join(', ')}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Context Menu Overlay */}
      {contextMenu && (
        <div
          style={{
            top: contextMenu.y,
            left: contextMenu.x
          }}
          className="fixed z-[999] bg-white dark:bg-[#14151a] border border-zinc-200 dark:border-white/[0.22] rounded-xl shadow-2xl py-1 min-w-[160px] animate-mac-dropdown"
        >
          <button
            onClick={() => {
              if (onAddSessionOnDate) {
                onAddSessionOnDate(contextMenu.dateStr);
              }
              setContextMenu(null);
            }}
            className="w-full text-left px-3.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            Thêm lịch dạy
          </button>
        </div>
      )}
    </div>
  );
}
