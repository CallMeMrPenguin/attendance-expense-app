import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';

interface MonthPickerDropdownProps {
  chartSelectedMonths: string[];
  toggleChartMonth?: (mStr: string) => void;
}

export const MonthPickerDropdown: React.FC<MonthPickerDropdownProps> = ({
  chartSelectedMonths,
  toggleChartMonth,
}) => {
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState<number>(() => {
    if (chartSelectedMonths && chartSelectedMonths.length > 0) {
      return parseInt(chartSelectedMonths[0].split('-')[0], 10) || new Date().getFullYear();
    }
    return new Date().getFullYear();
  });

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('[data-picker]')) {
        setMonthPickerOpen(false);
      }
    };
    if (monthPickerOpen) {
      window.addEventListener('click', handleOutsideClick);
    }
    return () => window.removeEventListener('click', handleOutsideClick);
  }, [monthPickerOpen]);

  return (
    <div className="relative" data-picker>
      <button
        type="button"
        onClick={() => setMonthPickerOpen(o => !o)}
        className="flex items-center gap-2 bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] hover:border-zinc-300 dark:hover:border-white/[0.34] text-zinc-700 dark:text-zinc-200 text-xs font-medium rounded-xl px-3.5 py-2 cursor-pointer transition-colors shadow-sm dark:shadow-none"
      >
        <CalendarIcon className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
        <span>
          {chartSelectedMonths.length === 1 
            ? `Tháng ${chartSelectedMonths[0].split('-')[1]}/${chartSelectedMonths[0].split('-')[0]}` 
            : `${chartSelectedMonths.length} tháng`
          }
        </span>
        <ChevronDown className={`h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500 transition-transform duration-200 ${monthPickerOpen ? 'rotate-180' : ''}`} />
      </button>

      {monthPickerOpen && (
        <div className="absolute top-full mt-2 right-0 z-50 bg-white dark:bg-[#14151a] border border-zinc-200 dark:border-white/[0.22] rounded-xl p-3 shadow-2xl w-64 animate-mac-dropdown">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Chọn tháng</span>
            <div className="flex items-center gap-1">
              <button 
                type="button"
                onClick={() => setPickerYear(y => y - 1)}
                className="p-1 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 px-1">{pickerYear}</span>
              <button 
                type="button"
                onClick={() => setPickerYear(y => y + 1)}
                className="p-1 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1">
            {['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'].map((mn, i) => {
              const mNum = String(i + 1).padStart(2, '0');
              const val = `${pickerYear}-${mNum}`;
              const isActive = chartSelectedMonths.includes(val);
              const currentDate = new Date();
              const curY = currentDate.getFullYear();
              const curM = currentDate.getMonth() + 1;
              const isFuture = pickerYear > curY || (pickerYear === curY && (i + 1) > curM);

              return (
                <button
                  key={mn}
                  type="button"
                  disabled={isFuture}
                  onClick={() => toggleChartMonth?.(val)}
                  className={`py-1.5 text-xs font-medium rounded-lg transition-colors ${
                    isFuture
                      ? 'text-zinc-300 dark:text-zinc-700 bg-transparent cursor-not-allowed'
                      : isActive
                        ? 'bg-indigo-600 text-white font-semibold cursor-pointer'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.06] hover:text-zinc-900 dark:hover:text-white cursor-pointer'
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
  );
};

export default MonthPickerDropdown;
