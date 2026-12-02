import React from 'react';
import { FileText, CalendarDays, ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { DAYS, formatDateVN, formatCleanTimeString, getEndTime } from '@/lib/utils';
import CustomDatePicker from '../CustomDatePicker';

interface SiblingCheck {
  id?: string;
  checked: boolean;
  date: string;
  day_of_week: string;
  time: string;
  duration: number;
}

interface RecurringDayConfig {
  checked: boolean;
  time: string;
  duration: number;
}

interface SessionRecurringConfigsSectionProps {
  currentSessionId?: string;
  siblings: SiblingCheck[];
  siblingsCollapsed: boolean;
  setSiblingsCollapsed: (val: boolean) => void;
  onSiblingCheck: (idOrDate: string, checked: boolean) => void;
  onSwitchSession?: (id: string) => void;
  recurringCollapsed: boolean;
  setRecurringCollapsed: (val: boolean) => void;
  recurringConfigs: Record<string, RecurringDayConfig>;
  onRecurringCheck: (day: string, checked: boolean) => void;
  onRecurringTimeChange: (day: string, time: string) => void;
  onRecurringDurationChange: (day: string, duration: number) => void;
  onAddSiblingSession?: (date: string, time: string, duration: number) => void;
}

export const SessionRecurringConfigsSection: React.FC<SessionRecurringConfigsSectionProps> = ({
  currentSessionId,
  siblings,
  siblingsCollapsed,
  setSiblingsCollapsed,
  onSiblingCheck,
  onSwitchSession,
  recurringCollapsed,
  setRecurringCollapsed,
  recurringConfigs,
  onRecurringCheck,
  onRecurringTimeChange,
  onRecurringDurationChange,
  onAddSiblingSession,
}) => {
  const [showAddForm, setShowAddForm] = React.useState(false);
  const [extraDate, setExtraDate] = React.useState(() => {
    return siblings[0]?.date || new Date().toISOString().split('T')[0];
  });
  const [extraTime, setExtraTime] = React.useState('18:00');
  const [extraDuration, setExtraDuration] = React.useState(2);

  return (
    <>
      {/* Block 2: Collapsible Sibling Sessions List */}
      <div className="border border-zinc-200 dark:border-white/[0.18] rounded-xl overflow-hidden bg-zinc-50 dark:bg-white/[0.02]">
        <button
          type="button"
          onClick={() => setSiblingsCollapsed(!siblingsCollapsed)}
          className="w-full px-4 py-3 hover:bg-zinc-100 dark:hover:bg-white/[0.04] flex justify-between items-center transition-colors select-none font-medium text-xs text-zinc-800 dark:text-zinc-200 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-indigo-400" />
            Buổi học trong tháng ({siblings.length})
          </span>
          {siblingsCollapsed ? <ChevronDown className="h-4 w-4 text-zinc-400" /> : <ChevronUp className="h-4 w-4 text-zinc-400" />}
        </button>

        {!siblingsCollapsed && (
          <div className="p-3.5 pt-1 space-y-3">
            <div className="max-h-[150px] overflow-y-auto space-y-1.5 pr-1">
              {siblings.map((sib) => {
                const isCurrent = sib.id === currentSessionId;
                return (
                  <div
                    key={sib.id || sib.date}
                    className={`flex items-center justify-between gap-2.5 p-2 rounded-lg border ${
                      isCurrent
                        ? 'bg-indigo-500/10 border-indigo-500/30'
                        : 'bg-white dark:bg-white/[0.02] border-zinc-200 dark:border-white/[0.15] hover:bg-zinc-100 dark:hover:bg-white/[0.05]'
                    }`}
                  >
                    <label className="flex items-center gap-2.5 cursor-pointer flex-grow overflow-hidden">
                      <input
                        type="checkbox"
                        checked={sib.checked}
                        onChange={(e) => onSiblingCheck(sib.id || sib.date, e.target.checked)}
                        className="h-4 w-4 rounded accent-indigo-500 cursor-pointer"
                      />
                      <span className={`text-xs font-medium truncate tabular-nums ${isCurrent ? 'text-indigo-700 dark:text-indigo-300 font-semibold' : 'text-zinc-700 dark:text-zinc-300'}`}>
                        {formatDateVN(sib.date)} ({formatCleanTimeString(sib.time)} - {getEndTime(sib.time, sib.duration)})
                        {isCurrent ? ' (Đang mở)' : ''}
                      </span>
                    </label>
                    {!isCurrent && onSwitchSession && sib.id && (
                      <button
                        type="button"
                        onClick={() => onSwitchSession(sib.id!)}
                        className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300 px-2 py-1 rounded-md hover:bg-indigo-500/10 transition-colors cursor-pointer select-none whitespace-nowrap"
                      >
                        Chi tiết
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Quick Add Extra Session Inline */}
            <div className="pt-1">
              {!showAddForm ? (
                <button
                  type="button"
                  onClick={() => setShowAddForm(true)}
                  className="flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 px-3 py-1.5 rounded-lg transition-colors cursor-pointer select-none"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Thêm buổi bù / buổi lẻ</span>
                </button>
              ) : (
                <div className="p-3 bg-white dark:bg-[#09090b] border border-zinc-200 dark:border-white/[0.22] rounded-xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-indigo-300">
                      Thêm 1 buổi lẻ
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400 block">Ngày học *</label>
                      <CustomDatePicker
                        value={extraDate}
                        onChange={(d) => setExtraDate(d)}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400 block">Giờ học *</label>
                      <input
                        type="time"
                        value={extraTime}
                        onChange={(e) => setExtraTime(e.target.value)}
                        className="w-full px-2.5 py-2 bg-zinc-50 dark:bg-[#111216] border border-zinc-300 dark:border-white/[0.22] rounded-xl text-xs font-medium text-zinc-900 dark:text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400 block">Số giờ *</label>
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        value={extraDuration}
                        onChange={(e) => setExtraDuration(parseFloat(e.target.value) || 2)}
                        className="w-full px-2.5 py-2 bg-zinc-50 dark:bg-[#111216] border border-zinc-300 dark:border-white/[0.22] rounded-xl text-xs font-medium text-zinc-900 dark:text-white text-center"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (onAddSiblingSession && extraDate) {
                          onAddSiblingSession(extraDate, extraTime, extraDuration);
                          setShowAddForm(false);
                        }
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Thêm vào danh sách</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Block 3: Collapsible Recurring Week Schedule */}
      <div className="border border-zinc-200 dark:border-white/[0.18] rounded-xl overflow-hidden bg-zinc-50 dark:bg-white/[0.02]">
        <button
          type="button"
          onClick={() => setRecurringCollapsed(!recurringCollapsed)}
          className="w-full px-4 py-3 hover:bg-zinc-100 dark:hover:bg-white/[0.04] flex justify-between items-center transition-colors select-none font-medium text-xs text-zinc-800 dark:text-zinc-200 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-indigo-400" />
            Lịch học định kỳ
          </span>
          {recurringCollapsed ? <ChevronDown className="h-4 w-4 text-zinc-400" /> : <ChevronUp className="h-4 w-4 text-zinc-400" />}
        </button>

        {!recurringCollapsed && (
          <div className="p-3.5 pt-1 space-y-2">
            {DAYS.map((day) => {
              const config = recurringConfigs[day];
              if (!config) return null;
              return (
                <div
                  key={day}
                  className={`flex flex-wrap items-center gap-3 p-2.5 rounded-lg border transition-colors ${
                    config.checked
                      ? 'bg-indigo-500/10 border-indigo-500/30'
                      : 'bg-white dark:bg-white/[0.02] border-zinc-200 dark:border-white/[0.15]'
                  }`}
                >
                  <label className="flex items-center gap-2 cursor-pointer font-medium text-xs min-w-[80px]">
                    <input
                      type="checkbox"
                      checked={config.checked}
                      onChange={(e) => onRecurringCheck(day, e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-indigo-500 cursor-pointer"
                    />
                    <span className={config.checked ? 'text-indigo-700 dark:text-indigo-300' : 'text-zinc-600 dark:text-zinc-400'}>
                      {day}
                    </span>
                  </label>

                  <div className="flex items-center gap-2 flex-grow justify-end md:justify-start">
                    <input
                      type="time"
                      value={config.time}
                      disabled={!config.checked}
                      onChange={(e) => onRecurringTimeChange(day, e.target.value)}
                      className="px-2 py-1 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-lg text-xs font-medium disabled:opacity-50 w-[100px] text-zinc-900 dark:text-white"
                    />

                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Số giờ</span>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      value={config.duration}
                      disabled={!config.checked}
                      onChange={(e) => onRecurringDurationChange(day, parseFloat(e.target.value) || 2)}
                      className="px-2 py-1 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-lg text-xs font-medium disabled:opacity-50 w-[60px] text-center text-zinc-900 dark:text-white"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};

export default SessionRecurringConfigsSection;
