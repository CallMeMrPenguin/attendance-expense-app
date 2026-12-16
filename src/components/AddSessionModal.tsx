import React, { useState } from 'react';
import { X, Calendar, Plus, Clock, Loader2, AlertTriangle, Users, Sparkles, CheckCircle2, RotateCcw } from 'lucide-react';
import { dbClient } from '@/lib/sqlite-client';
import {
  DAYS,
  getDatesForWeekday,
  checkOverlaps,
  getStudentColor,
  formatCleanTimeString,
  getEndTime,
  formatDateVN,
  formatVND,
  Session,
  formatNumberDots,
  parseNumberDots,
  sanitizeSessionPayload,
  cleanString
} from '@/lib/utils';
import CustomSelect from './CustomSelect';
import CustomDatePicker from './CustomDatePicker';

interface AddSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTeacherName: string;
  selectedMonth: string; // "YYYY-MM"
  existingSessions: Session[];
  onSave: () => void;
  teachers?: string[];
  currentUser?: {
    id?: string;
    role: 'admin' | 'teacher' | 'user';
    teacherName: string;
  };
  preSelectedDate?: string | null;
  onClearExclusion?: (jobName: string, teacherOverride?: string) => Promise<void>;
  sessionStudentConfigs?: Record<string, any>;
  onSaveSessionStudentConfigs?: (teacherName: string, configs: Record<string, any>) => void;
  scheduleTemplates?: Record<string, any>;
  onSaveScheduleTemplates?: (teacherName: string, templates: Record<string, any>, userId?: string) => Promise<void>;
  incomeCategories?: string[];
  initialScheduleData?: any;
}

interface DayConfig {
  checked: boolean;
  time: string;
  duration: number;
}

const PALETTE = [
  '#7c3aed', // Vivid Purple Violet
  '#0ea5e9', // Sky Blue
  '#10b981', // Emerald Green
  '#f59e0b', // Amber Gold
  '#ec4899', // Hot Pink
  '#06b6d4', // Cyan Teal
  '#f97316', // Bright Orange
  '#84cc16', // Lime Green
  '#a78bfa', // Lavender
  '#fb7185', // Rose Red
];

export default function AddSessionModal({
  isOpen,
  onClose,
  activeTeacherName,
  selectedMonth,
  existingSessions,
  onSave,
  teachers = [],
  currentUser,
  preSelectedDate,
  onClearExclusion,
  sessionStudentConfigs,
  onSaveSessionStudentConfigs,
  scheduleTemplates,
  onSaveScheduleTemplates,
  incomeCategories: propIncomeCategories,
  initialScheduleData
}: AddSessionModalProps) {
  const [assignedTeacherName, setAssignedTeacherName] = useState(activeTeacherName);
  const [studentName, setStudentName] = useState('');
  const [studentCount, setStudentCount] = useState<number>(1);
  const [studentNames, setStudentNames] = useState<string[]>([]);
  const [pricePerStudent, setPricePerStudent] = useState<string>('');
  const [price, setPrice] = useState('');
  const [status, setStatus] = useState('Chưa làm');
  const [selectedExistingScheduleName, setSelectedExistingScheduleName] = useState<string | null>(null);

  // Load custom income categories from prop or default
  const incomeCategories = React.useMemo(() => {
    if (propIncomeCategories && propIncomeCategories.length > 0) {
      return propIncomeCategories;
    }
    return ['Gia Sư', 'Lương', 'Thu Nợ', 'Khác'];
  }, [propIncomeCategories]);

  const [incomeCategory, setIncomeCategory] = useState(
    propIncomeCategories && propIncomeCategories.length > 0 ? propIncomeCategories[0] : 'Gia Sư'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [color, setColor] = useState('#7c3aed');
  const [isColorCustomized, setIsColorCustomized] = useState(false);
  const [loaiHinh, setLoaiHinh] = useState<'co_dinh' | 'tam_thoi'>('co_dinh');
  const [autoCheckIn, setAutoCheckIn] = useState(true);
  const colorInputRef = React.useRef<HTMLInputElement>(null);

  // Initial weekday configurations (default to Mon enabled, others disabled)
  const [dayConfigs, setDayConfigs] = useState<Record<string, DayConfig>>(
    DAYS.reduce((acc, day) => {
      acc[day] = {
        checked: day === 'Thứ 2',
        time: '18:00',
        duration: 2,
      };
      return acc;
    }, {} as Record<string, DayConfig>)
  );
  const [isSingleSession, setIsSingleSession] = useState(false);
  const [singleDate, setSingleDate] = useState('');
  const [singleTime, setSingleTime] = useState('18:00');
  const [singleDuration, setSingleDuration] = useState(2);

  // Extract unique schedules from existingSessions and sessionStudentConfigs to allow quick autofill
  const existingSchedules = React.useMemo(() => {
    const map = new Map<string, {
      name: string;
      color: string;
      income_category: string;
      student_count: number;
      price_per_student: number;
      price: number;
      student_names: string[];
      time: string;
      duration: number;
      auto_check_in: boolean;
      loai_hinh: 'co_dinh' | 'tam_thoi';
      total_sessions: number;
    }>();

    (existingSessions || []).forEach((s) => {
      const name = (s.job_name || s.student_name || '').trim();
      if (!name) return;
      const count = s.student_count || 1;
      const p = Number(s.price) || 0;
      const pPer = s.price_per_student || (count > 0 ? Math.round(p / count) : p);

      if (!map.has(name)) {
        map.set(name, {
          name,
          color: s.color || getStudentColor(name),
          income_category: s.income_category || s.category || 'Gia Sư',
          student_count: count,
          price_per_student: pPer,
          price: p,
          student_names: s.student_names || (count > 1 ? Array.from({ length: count }, (_, i) => `Học sinh ${i + 1}`) : []),
          time: formatCleanTimeString(s.time) || '18:00',
          duration: Number(s.duration) || 2,
          auto_check_in: s.auto_check_in ?? s.auto_checkin ?? true,
          loai_hinh: (s.loai_hinh || s.loai_hinh_lich || 'co_dinh') as 'co_dinh' | 'tam_thoi',
          total_sessions: 1,
        });
      } else {
        const item = map.get(name)!;
        item.total_sessions += 1;
        if ((s.loai_hinh || s.loai_hinh_lich) === 'co_dinh') {
          item.loai_hinh = 'co_dinh';
        }
        if (s.student_names && s.student_names.length > item.student_names.length) {
          item.student_names = s.student_names;
        }
      }
    });

    return Array.from(map.values()).sort((a, b) => b.total_sessions - a.total_sessions || a.name.localeCompare(b.name));
  }, [existingSessions]);

  const handleSelectExistingSchedule = (sched: typeof existingSchedules[0]) => {
    setSelectedExistingScheduleName(sched.name);
    setStudentName(sched.name);
    setIncomeCategory(sched.income_category || 'Gia Sư');
    setColor(sched.color || '#7c3aed');
    setIsColorCustomized(true);
    setStudentCount(sched.student_count || 1);
    setStudentNames(sched.student_names || (sched.student_count > 1 ? Array.from({ length: sched.student_count }, (_, i) => `Học sinh ${i + 1}`) : []));
    setPrice(sched.price ? String(sched.price) : '');
    setPricePerStudent(sched.price_per_student ? String(sched.price_per_student) : '');
    setSingleTime(sched.time || '18:00');
    setSingleDuration(sched.duration || 2);
    setAutoCheckIn(sched.auto_check_in ?? true);
    setLoaiHinh('tam_thoi');
    setIsSingleSession(true);
    if (!singleDate) {
      const todayStr = new Date().toISOString().split('T')[0];
      setSingleDate(todayStr.startsWith(selectedMonth) ? todayStr : `${selectedMonth}-01`);
    }
  };

  const handleResetToNewSchedule = () => {
    setSelectedExistingScheduleName(null);
    setStudentName('');
    setStudentCount(1);
    setStudentNames([]);
    setPrice('');
    setPricePerStudent('');
    setColor('#7c3aed');
    setIsColorCustomized(false);
    setLoaiHinh('co_dinh');
    setIsSingleSession(false);
  };

  React.useEffect(() => {
    if (isOpen) {
      if (initialScheduleData) {
        const s = initialScheduleData;
        const sName = s.name || s.job_name || s.student_name || '';
        setSelectedExistingScheduleName(sName);
        setStudentName(sName);
        const count = s.student_count || 1;
        setStudentCount(count);
        setStudentNames(s.student_names || (count > 1 ? Array.from({ length: count }, (_, i) => `Học sinh ${i + 1}`) : []));
        const p = Number(s.price) || 0;
        const pPer = s.price_per_student || (count > 0 ? Math.round(p / count) : p);
        setPrice(p ? String(p) : '');
        setPricePerStudent(pPer ? String(pPer) : '');
        setStatus('Chưa làm');
        if (s.color) {
          setColor(s.color);
          setIsColorCustomized(true);
        }
        if (s.income_category) {
          setIncomeCategory(s.income_category);
        }
        if (s.time) {
          setSingleTime(formatCleanTimeString(s.time));
        }
        if (s.duration) {
          setSingleDuration(Number(s.duration));
        }
        setIsSingleSession(true);
        setLoaiHinh('tam_thoi');
        const rawAuto = s.auto_check_in ?? s.auto_checkin ?? true;
        setAutoCheckIn(rawAuto !== false && rawAuto !== 0);
        if (preSelectedDate) {
          setSingleDate(preSelectedDate);
        } else {
          const todayStr = new Date().toISOString().split('T')[0];
          setSingleDate(todayStr.startsWith(selectedMonth) ? todayStr : `${selectedMonth}-01`);
        }
      } else {
        setSelectedExistingScheduleName(null);
        setIsSingleSession(false);
        setSingleDate(preSelectedDate || `${selectedMonth}-01`);
        setStudentName('');
        setStudentCount(1);
        setStudentNames([]);
        setPricePerStudent('');
        setPrice('');
        setStatus('Chưa làm');
        setColor('#7c3aed');
        setIsColorCustomized(false);
        setLoaiHinh('co_dinh');
        setAutoCheckIn(true);
        setSingleTime('18:00');
        setSingleDuration(2);
        let defaultDay = 'Thứ 2';
        if (preSelectedDate) {
          const dObj = new Date(preSelectedDate);
          if (!isNaN(dObj.getTime())) {
            const dIdx = dObj.getUTCDay();
            defaultDay = DAYS[dIdx === 0 ? 6 : dIdx - 1] || 'Thứ 2';
          }
        }
        setDayConfigs(
          DAYS.reduce((acc, day) => {
            acc[day] = {
              checked: day === defaultDay,
              time: '18:00',
              duration: 2,
            };
            return acc;
          }, {} as Record<string, DayConfig>)
        );
      }
    }
  }, [isOpen, preSelectedDate, selectedMonth, initialScheduleData]);

  const handlePriceChange = (valStr: string) => {
    const rawVal = parseNumberDots(valStr);
    const val = rawVal ? rawVal.toString() : '';
    setPrice(val);
    if (val && studentCount > 0) {
      setPricePerStudent(Math.round(Number(val) / studentCount).toString());
    } else if (!val) {
      setPricePerStudent('');
    }
  };

  const handlePricePerStudentChange = (valStr: string) => {
    const rawVal = parseNumberDots(valStr);
    const val = rawVal ? rawVal.toString() : '';
    setPricePerStudent(val);
    if (val) {
      setPrice((Number(val) * studentCount).toString());
    } else {
      setPrice('');
    }
  };

  const handleStudentCountChange = (newCount: number) => {
    const validCount = Math.max(1, newCount);
    setStudentCount(validCount);
    setStudentNames((prev) => {
      const next = [...prev];
      if (next.length < validCount) {
        while (next.length < validCount) {
          next.push('');
        }
      } else if (next.length > validCount) {
        return next.slice(0, validCount);
      }
      return next;
    });
    if (pricePerStudent) {
      setPrice((Number(pricePerStudent) * validCount).toString());
    } else if (price) {
      setPricePerStudent(Math.round(Number(price) / validCount).toString());
    }
  };

  const handleStudentNameIndexChange = (index: number, val: string) => {
    setStudentNames((prev) => {
      const next = [...prev];
      next[index] = val;
      return next;
    });
  };

  const [warningMsg, setWarningMsg] = useState('');
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [pendingCandidates, setPendingCandidates] = useState<any[]>([]);

  // Get colors used by other students in existingSessions
  const usedColors = React.useMemo(() => {
    const currentTypedName = (studentName || '').trim().toLowerCase();
    const otherStudentsSessions = (existingSessions || []).filter(
      (s) => (s?.student_name || s?.job_name || '').trim().toLowerCase() !== currentTypedName
    );
    const colors = otherStudentsSessions.map((s) => (s?.color || '').toLowerCase()).filter(Boolean);
    return Array.from(new Set(colors));
  }, [existingSessions, studentName]);

  const availablePalette = PALETTE.filter((c) => !usedColors.includes(c.toLowerCase()));

  const handleColorChange = (newColor: string) => {
    if (usedColors.includes(newColor.toLowerCase())) {
      setError('Màu sắc này đã được sử dụng cho học sinh khác. Vui lòng chọn màu khác.');
      return;
    }
    setError('');
    setColor(newColor);
    setIsColorCustomized(true);
  };

  if (!isOpen) return null;

  const handleCheckboxChange = (day: string, checked: boolean) => {
    setDayConfigs((prev) => ({
      ...prev,
      [day]: { ...prev[day], checked },
    }));
  };

  const handleTimeChange = (day: string, time: string) => {
    setDayConfigs((prev) => ({
      ...prev,
      [day]: { ...prev[day], time },
    }));
  };

  const handleDurationChange = (day: string, duration: number) => {
    setDayConfigs((prev) => ({
      ...prev,
      [day]: { ...prev[day], duration },
    }));
  };

  const executeInsert = async (candidatesToInsert: any[]) => {
    setLoading(true);
    setError('');
    try {
      const sanitized = candidatesToInsert.map(sanitizeSessionPayload);
      const { error: insertError } = await dbClient
        .from('sessions')
        .insert(sanitized);

      if (insertError) {
        throw new Error(insertError.message);
      }

      const clearedName = studentName.trim();
      setStudentName('');
      setPrice('');
      setStatus('Chưa dạy');
      setColor('#7c3aed');
      setIsColorCustomized(false);
      setLoaiHinh('co_dinh');
      setAutoCheckIn(true);
      setShowWarningModal(false);

      setDayConfigs(
        DAYS.reduce((acc, day) => {
          acc[day] = {
            checked: day === 'Thứ 2',
            time: '18:00',
            duration: 2,
          };
          return acc;
        }, {} as Record<string, DayConfig>)
      );

      if (onClearExclusion && clearedName) {
        try {
          await onClearExclusion(clearedName, assignedTeacherName);
        } catch (exErr) {
          console.error('Error in onClearExclusion:', exErr);
        }
      }

      onSave();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Lỗi khi tạo lịch dạy.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim()) {
      setError('Vui lòng nhập tên học sinh.');
      return;
    }
    if (!price || Number(price) <= 0) {
      setError('Vui lòng nhập giá học phí hợp lệ.');
      return;
    }
    if (usedColors.includes(color.toLowerCase())) {
      setError('Màu sắc này đã được sử dụng cho học sinh khác. Vui lòng chọn màu khác.');
      return;
    }

    if (!isSingleSession) {
      const selectedDays = Object.entries(dayConfigs).filter(([_, config]) => config.checked);
      if (selectedDays.length === 0) {
        setError('Vui lòng chọn ít nhất 1 thứ trong tuần!');
        return;
      }
    }

    setLoading(true);
    setError('');

    try {
      const sessionColor = color;
      const candidates: any[] = [];
      const pPerStudent = Number(pricePerStudent) || (studentCount > 0 ? Math.round(Number(price) / studentCount) : Number(price));

      const cleanStudentNames = Array.from({ length: studentCount }, (_, i) => {
        const typed = (studentNames[i] || '').trim();
        return typed || `Học sinh ${i + 1}`;
      });

      if (isSingleSession) {
        if (!singleDate) {
          throw new Error('Vui lòng chọn ngày học!');
        }
        const dateObj = new Date(singleDate);
        const dayIndex = dateObj.getUTCDay();
        const dayMapIndex = dayIndex === 0 ? 6 : dayIndex - 1;
        const dayOfWeekStr = DAYS[dayMapIndex];

        candidates.push({
          id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : undefined,
          user_name: assignedTeacherName,
          job_name: studentName.trim(),
          teacher_name: assignedTeacherName,
          student_name: studentName.trim(),
          day_of_week: dayOfWeekStr,
          time: formatCleanTimeString(singleTime),
          duration: Number(singleDuration),
          price: Number(price),
          status: status,
          month_year: singleDate.substring(0, 7),
          color: sessionColor,
          date: singleDate,
          auto_check_in: autoCheckIn,
          auto_checkin: autoCheckIn,
          loai_hinh_lich: loaiHinh,
          loai_hinh: loaiHinh,
          income_category: incomeCategory,
          student_count: studentCount,
          price_per_student: pPerStudent,
          original_student_count: studentCount,
          student_names: cleanStudentNames,
          present_students: cleanStudentNames,
          absent_students: [],
        });
      } else {
        const selectedDays = Object.entries(dayConfigs).filter(([_, config]) => config.checked);
        selectedDays.forEach(([day, config]) => {
          const dates = getDatesForWeekday(selectedMonth, day);
          dates.forEach((dStr) => {
            candidates.push({
              id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : undefined,
              user_name: assignedTeacherName,
              job_name: studentName.trim(),
              teacher_name: assignedTeacherName,
              student_name: studentName.trim(),
              day_of_week: day,
              time: formatCleanTimeString(config.time),
              duration: Number(config.duration),
              price: Number(price),
              status: status,
              month_year: selectedMonth,
              color: sessionColor,
              date: dStr,
              auto_check_in: autoCheckIn,
              auto_checkin: autoCheckIn,
              loai_hinh_lich: 'co_dinh',
              loai_hinh: 'co_dinh',
              income_category: incomeCategory,
              student_count: studentCount,
              price_per_student: pPerStudent,
              original_student_count: studentCount,
              student_names: cleanStudentNames,
              present_students: cleanStudentNames,
              absent_students: [],
            });
          });
        });
      }

      // Save class student configuration to SQLite
      if (onSaveSessionStudentConfigs && studentName.trim()) {
        const classKey = `class_${cleanString(studentName.trim())}`;
        const updatedConfigs = {
          ...(sessionStudentConfigs || {}),
          [classKey]: {
            student_count: studentCount,
            price_per_student: pPerStudent,
            original_student_count: studentCount,
            student_names: cleanStudentNames,
          },
        };
        onSaveSessionStudentConfigs(assignedTeacherName, updatedConfigs);
      }

      // Persist permanent recurring template when creating a fixed (co_dinh) schedule
      if (!isSingleSession && loaiHinh === 'co_dinh' && onSaveScheduleTemplates && studentName.trim()) {
        const tplDays: Record<string, { time: string; duration: number }> = {};
        Object.entries(dayConfigs).forEach(([day, cfg]) => {
          if (cfg.checked) {
            tplDays[day] = {
              time: formatCleanTimeString(cfg.time),
              duration: Number(cfg.duration || 2),
            };
          }
        });
        if (Object.keys(tplDays).length > 0) {
          const tplKey = `tpl_${cleanString(studentName.trim())}`;
          const updatedTemplates = {
            ...(scheduleTemplates || {}),
            [tplKey]: {
              job_name: studentName.trim(),
              loai_hinh: 'co_dinh',
              effective_month: selectedMonth,
              effective_from: `${selectedMonth}-01`,
              days: tplDays,
              price: Number(price),
              color: sessionColor,
              income_category: incomeCategory,
              auto_checkin: autoCheckIn,
              student_count: studentCount,
              price_per_student: pPerStudent,
              original_student_count: studentCount,
              student_names: cleanStudentNames,
              updated_at: new Date().toISOString(),
            },
          };
          onSaveScheduleTemplates(assignedTeacherName, updatedTemplates, currentUser?.id);
        }
      }

      const overlaps = checkOverlaps(candidates, existingSessions);
      if (overlaps.length > 0) {
        let msg = '';
        const strictOverlaps = overlaps.filter((o) => o.type === 'overlap');
        const gapWarnings = overlaps.filter((o) => o.type === 'gap');

        if (strictOverlaps.length > 0) {
          msg += 'Cảnh báo trùng lịch dạy của giáo viên:\n';
          strictOverlaps.forEach((o) => {
            msg += `- ${o.newS.student_name} (${o.newS.time}) trùng với ${o.extS.student_name} (${o.extS.time} - ${getEndTime(o.extS.time, o.extS.duration)}) vào ${formatDateVN(o.extS.date)}\n`;
          });
        }

        if (gapWarnings.length > 0) {
          msg += '\nCảnh báo ca dạy cách nhau dưới 15 phút:\n';
          gapWarnings.forEach((o) => {
            msg += `- ${o.newS.student_name} (${o.newS.time}) gần ca ${o.extS.student_name} (${o.extS.time}) vào ${formatDateVN(o.extS.date)}\n`;
          });
        }

        setPendingCandidates(candidates);
        setWarningMsg(msg);
        setShowWarningModal(true);
        setLoading(false);
        return;
      }

      await executeInsert(candidates);
    } catch (err: any) {
      setError(err.message || 'Lỗi khi tạo lịch dạy.');
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/85 z-[100] flex items-center justify-center p-4 overflow-hidden pointer-events-auto select-none animate-mac-backdrop"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Overlap Warning Custom Modal */}
      {showWarningModal && (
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
                onClick={() => setShowWarningModal(false)}
                className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-700 dark:text-zinc-300 text-xs font-medium rounded-xl cursor-pointer transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={() => executeInsert(pendingCandidates)}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold rounded-xl cursor-pointer transition-colors"
              >
                Vẫn lưu
              </button>
            </div>
          </div>
        </div>
      )}

      <div
        className="bg-white dark:bg-[#111216] text-zinc-900 dark:text-zinc-100 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden border border-zinc-200 dark:border-white/[0.22] flex flex-col max-h-[90vh] pointer-events-auto animate-mac-modal"
        onClick={(e) => e.stopPropagation()}
      >

        {/* Header */}
        <div className="px-6 py-4 flex justify-between items-center bg-white dark:bg-[#111216] border-b border-zinc-200 dark:border-white/[0.15] shrink-0">
          <h2 className="text-base font-semibold flex items-center gap-2 text-zinc-900 dark:text-white">
            <Calendar className="h-4 w-4 text-indigo-400" />
            Thêm ca dạy mới
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-zinc-100 dark:hover:bg-white/[0.06] rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-grow overflow-y-auto flex flex-col">
          <div className="px-6 pb-6 pt-1 space-y-5 flex-grow">
            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-xs">
                {error}
              </div>
            )}

            {currentUser?.role === 'admin' && teachers.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-zinc-600 dark:text-zinc-400 text-xs font-medium block">
                  Giáo viên phụ trách
                </label>
                <CustomSelect
                  value={assignedTeacherName}
                  onChange={(val) => setAssignedTeacherName(val)}
                  options={teachers}
                  placeholder="Chọn giáo viên"
                />
              </div>
            )}

            {/* Quick Autofill from Existing Schedule */}
            {existingSchedules.length > 0 && (
              <div className="p-3.5 bg-zinc-50 dark:bg-white/[0.02] border border-zinc-200 dark:border-white/[0.18] rounded-xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-indigo-400" />
                    <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                      Điền nhanh từ lịch đã có
                    </span>
                  </div>
                  {selectedExistingScheduleName && (
                    <button
                      type="button"
                      onClick={handleResetToNewSchedule}
                      className="flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Nhập mới</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5 pt-0.5 max-h-[130px] overflow-y-auto custom-scrollbar">
                  {existingSchedules.map((sched) => {
                    const isSelected = selectedExistingScheduleName === sched.name;
                    return (
                      <button
                        key={sched.name}
                        type="button"
                        onClick={() => handleSelectExistingSchedule(sched)}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer select-none ${isSelected
                          ? 'bg-indigo-600 text-white border-indigo-500'
                          : 'bg-white dark:bg-white/[0.03] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-white/[0.18] hover:border-zinc-300 dark:hover:border-white/[0.34] hover:bg-zinc-100 dark:hover:bg-white/[0.06]'
                          }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: sched.color }}
                        />
                        <span className="truncate max-w-[150px]">{sched.name}</span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded tabular-nums ${isSelected ? 'bg-black/25 text-white' : 'bg-zinc-200/70 dark:bg-white/[0.05] text-zinc-600 dark:text-zinc-400'
                          }`}>
                          {sched.student_count > 1 ? `${sched.student_count} HS` : formatVND(sched.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selectedExistingScheduleName && (
                  <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-lg">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Đã áp dụng từ &ldquo;{selectedExistingScheduleName}&rdquo; (Chế độ 1 buổi)
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="studentName" className="text-zinc-600 dark:text-zinc-400 text-xs font-medium">
                Tên công việc / Học sinh *
              </label>
              <input
                id="studentName"
                type="text"
                required
                value={studentName}
                onChange={(e) => {
                  const val = e.target.value;
                  setStudentName(val);
                  if (!isColorCustomized) {
                    const defColor = getStudentColor(val.trim());
                    const currentTypedName = (val || '').trim().toLowerCase();
                    const otherStudentsSessions = (existingSessions || []).filter(
                      (s) => (s?.student_name || s?.job_name || '').trim().toLowerCase() !== currentTypedName
                    );
                    const otherColors = new Set(otherStudentsSessions.map((s) => (s?.color || '').toLowerCase()).filter(Boolean));
                    if (otherColors.has((defColor || '').toLowerCase())) {
                      const available = PALETTE.find((c) => !otherColors.has((c || '').toLowerCase()));
                      setColor(available || '#7c3aed');
                    } else {
                      setColor(defColor);
                    }
                  }
                }}
                placeholder="VD: Nguyễn Văn Nam"
                className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-xl text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-zinc-600 dark:text-zinc-400 text-xs font-medium block">
                  Danh mục thu nhập
                </label>
                <CustomSelect
                  value={incomeCategory}
                  onChange={(val) => setIncomeCategory(val)}
                  options={incomeCategories}
                  placeholder="Chọn danh mục"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-zinc-600 dark:text-zinc-400 text-xs font-medium block">
                  Số học sinh / buổi
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleStudentCountChange(studentCount - 1)}
                    className="w-10 h-10 rounded-xl bg-zinc-200/70 hover:bg-zinc-300/70 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-800 dark:text-white font-semibold text-base flex items-center justify-center cursor-pointer transition-colors"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={1}
                    value={studentCount}
                    onChange={(e) => handleStudentCountChange(parseInt(e.target.value) || 1)}
                    className="w-16 text-center font-semibold px-2 py-2 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-xl text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500 tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => handleStudentCountChange(studentCount + 1)}
                    className="w-10 h-10 rounded-xl bg-zinc-200/70 hover:bg-zinc-300/70 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-800 dark:text-white font-semibold text-base flex items-center justify-center cursor-pointer transition-colors"
                  >
                    +
                  </button>
                  <span className="text-xs text-zinc-400 ml-1 tabular-nums">
                    {studentCount} HS
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="pricePerStudent" className="text-zinc-600 dark:text-zinc-400 text-xs font-medium block">
                  Học phí / 1 HS (VNĐ)
                </label>
                <input
                  id="pricePerStudent"
                  type="text"
                  value={pricePerStudent ? formatNumberDots(pricePerStudent) : ''}
                  onChange={(e) => handlePricePerStudentChange(e.target.value)}
                  placeholder="VD: 100.000"
                  className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-xl text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500 tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="price" className="text-zinc-600 dark:text-zinc-400 text-xs font-medium block">
                  Tổng học phí ({studentCount} HS) *
                </label>
                <input
                  id="price"
                  type="text"
                  required
                  value={price ? formatNumberDots(price) : ''}
                  onChange={(e) => handlePriceChange(e.target.value)}
                  placeholder="VD: 200.000"
                  className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-xl text-sm font-semibold text-emerald-600 dark:text-emerald-400 focus:outline-none focus:border-indigo-500 tabular-nums"
                />
              </div>
            </div>

            {/* Student Names Roster Section when studentCount > 1 */}
            {studentCount > 1 && (
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-white/[0.02] border border-zinc-200 dark:border-white/[0.18] space-y-2.5 animate-fade-in">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-indigo-400" />
                  <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                    Danh sách học sinh ({studentCount} HS)
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Array.from({ length: studentCount }).map((_, idx) => (
                    <div key={idx} className="space-y-1">
                      <label className="text-[11px] text-zinc-600 dark:text-zinc-400">
                        Học sinh #{idx + 1}
                      </label>
                      <input
                        type="text"
                        value={studentNames[idx] || ''}
                        onChange={(e) => handleStudentNameIndexChange(idx, e.target.value)}
                        placeholder={`Học sinh ${idx + 1}`}
                        className="w-full px-3 py-2 bg-white dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 font-medium"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="space-y-2">
              <label className="text-zinc-600 dark:text-zinc-400 text-xs font-medium block">
                Màu hiển thị
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                {availablePalette.map((c) => {
                  const isActive = color.toLowerCase() === c.toLowerCase();
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setColor(c);
                        setIsColorCustomized(true);
                      }}
                      style={{ backgroundColor: c }}
                      className={`w-6 h-6 rounded-full transition-all cursor-pointer ${isActive
                        ? 'ring-2 ring-zinc-900 dark:ring-white ring-offset-2 ring-offset-white dark:ring-offset-[#111216] scale-110'
                        : 'hover:scale-105 opacity-80 hover:opacity-100'
                        }`}
                      title={`Chọn màu ${c}`}
                    />
                  );
                })}

                {/* Custom Color Button */}
                <button
                  type="button"
                  onClick={() => colorInputRef.current?.click()}
                  style={{
                    backgroundColor: PALETTE.includes(color.toLowerCase()) ? '#27272a' : color,
                  }}
                  className={`w-6 h-6 rounded-full flex items-center justify-center transition-all cursor-pointer border border-zinc-300 dark:border-white/[0.30] ${!PALETTE.includes(color.toLowerCase())
                    ? 'ring-2 ring-zinc-900 dark:ring-white ring-offset-2 ring-offset-white dark:ring-offset-[#111216] scale-110'
                    : 'hover:scale-105'
                    }`}
                  title="Màu tùy chỉnh"
                >
                  <span className="text-xs font-medium text-white">+</span>
                </button>
                <input
                  ref={colorInputRef}
                  type="color"
                  value={color}
                  onChange={(e) => handleColorChange(e.target.value)}
                  className="hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="initialStatus" className="text-zinc-600 dark:text-zinc-400 text-xs font-medium block">
                  Trạng thái
                </label>
                <CustomSelect
                  value={status}
                  onChange={(val) => setStatus(val)}
                  options={['Chưa làm', 'Đã làm', 'Hủy']}
                  placeholder="Chọn trạng thái"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="loaiHinh" className="text-zinc-600 dark:text-zinc-400 text-xs font-medium block">
                  Loại hình
                </label>
                <CustomSelect
                  value={loaiHinh}
                  onChange={(val) => {
                    const nextType = val as 'co_dinh' | 'tam_thoi';
                    setLoaiHinh(nextType);
                    setIsSingleSession(nextType === 'tam_thoi');
                  }}
                  options={[
                    { value: 'co_dinh', label: 'Cố định (Cả tháng)' },
                    { value: 'tam_thoi', label: 'Tạm thời / Học bù' },
                  ]}
                  placeholder="Chọn loại hình"
                />
              </div>

              <div className="space-y-1.5 flex flex-col justify-end pb-0.5">
                <button
                  type="button"
                  onClick={() => setAutoCheckIn(prev => !prev)}
                  className={`w-full h-10 flex items-center justify-between px-3.5 rounded-xl border transition-colors text-xs font-medium cursor-pointer select-none ${autoCheckIn
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-zinc-50 dark:bg-[#09090b] border-zinc-200 dark:border-white/[0.22] text-zinc-600 dark:text-zinc-400'
                    }`}
                >
                  <span>{autoCheckIn ? 'Điểm danh tự động' : 'Điểm danh thủ công'}</span>
                  <div className={`w-8 h-4.5 rounded-full transition-colors relative shrink-0 ${autoCheckIn ? 'bg-emerald-500' : 'bg-zinc-700'}`}>
                    <div className={`w-3.5 h-3.5 bg-white rounded-full absolute top-0.5 transition-transform ${autoCheckIn ? 'translate-x-4' : 'translate-x-0.5'}`} />
                  </div>
                </button>
              </div>
            </div>

            {/* Toggle Mode Segmented Control */}
            <div className="relative flex bg-zinc-200/70 dark:bg-[#09090b] p-1 rounded-xl border border-zinc-200 dark:border-white/[0.18] text-xs font-medium select-none">
              <div
                className="absolute top-1 bottom-1 rounded-lg bg-white shadow-sm dark:bg-[#27272a] dark:shadow-none transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] pointer-events-none"
                style={{
                  left: !isSingleSession ? '4px' : 'calc(50% + 1px)',
                  width: 'calc(50% - 4px)',
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setIsSingleSession(false);
                  setLoaiHinh('co_dinh');
                }}
                className={`relative z-10 flex-1 py-2 text-center transition-colors cursor-pointer ${!isSingleSession
                  ? 'text-zinc-900 dark:text-white font-semibold'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
              >
                Lịch định kỳ cả tháng
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsSingleSession(true);
                  setLoaiHinh('tam_thoi');
                }}
                className={`relative z-10 flex-1 py-2 text-center transition-colors cursor-pointer ${isSingleSession
                  ? 'text-zinc-900 dark:text-white font-semibold'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
              >
                Một buổi duy nhất
              </button>
            </div>

            {isSingleSession ? (
              <div className="space-y-4 bg-zinc-50 dark:bg-white/[0.02] border border-zinc-200 dark:border-white/[0.18] p-4 rounded-xl">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-zinc-600 dark:text-zinc-400 text-xs font-medium block">
                      Ngày học *
                    </label>
                    <CustomDatePicker
                      value={singleDate}
                      onChange={(dateStr) => setSingleDate(dateStr)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-zinc-600 dark:text-zinc-400 text-xs font-medium block">
                      Giờ học *
                    </label>
                    <input
                      type="time"
                      value={singleTime}
                      required={isSingleSession}
                      onChange={(e) => setSingleTime(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-zinc-900 dark:text-white rounded-xl text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-zinc-600 dark:text-zinc-400 text-xs font-medium block">
                      Số giờ học *
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="10"
                      value={singleDuration}
                      required={isSingleSession}
                      onChange={(e) => setSingleDuration(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 bg-white dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-zinc-900 dark:text-white rounded-xl text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <label className="text-zinc-800 dark:text-zinc-200 font-medium text-xs block">
                  Lịch học định kỳ
                </label>

                <div className="space-y-1.5 max-h-[30vh] overflow-y-auto pr-1">
                  {DAYS.map((day) => {
                    const config = dayConfigs[day];
                    return (
                      <div
                        key={day}
                        className={`flex flex-wrap items-center gap-3 p-2.5 rounded-xl border transition-colors ${config.checked
                          ? 'bg-indigo-500/10 border-indigo-500/30'
                          : 'bg-white dark:bg-white/[0.02] border-zinc-200 dark:border-white/[0.15]'
                          }`}
                      >
                        <label className="flex items-center gap-2 cursor-pointer select-none font-medium text-xs min-w-[90px]">
                          <input
                            type="checkbox"
                            checked={config.checked}
                            onChange={(e) => handleCheckboxChange(day, e.target.checked)}
                            className="h-4 w-4 rounded accent-indigo-500 cursor-pointer"
                          />
                          <span className={config.checked ? 'text-indigo-700 dark:text-indigo-300' : 'text-zinc-600 dark:text-zinc-400'}>
                            {day}
                          </span>
                        </label>

                        <div className="flex items-center gap-2 flex-grow justify-end md:justify-start">
                          <Clock className={`h-3.5 w-3.5 ${config.checked ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-400 dark:text-zinc-500'}`} />
                          <input
                            type="time"
                            value={config.time}
                            disabled={!config.checked}
                            onChange={(e) => handleTimeChange(day, e.target.value)}
                            className="px-2 py-1 bg-white dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-zinc-900 dark:text-white rounded-lg text-xs font-medium disabled:opacity-50 w-[105px]"
                          />

                          <span className="text-xs text-zinc-400">Số giờ</span>
                          <input
                            type="number"
                            step="0.5"
                            min="0.5"
                            max="24"
                            value={config.duration}
                            disabled={!config.checked}
                            onChange={(e) => handleDurationChange(day, parseFloat(e.target.value) || 2)}
                            className="px-2 py-1 bg-white dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-zinc-900 dark:text-white rounded-lg text-xs font-medium disabled:opacity-50 w-[64px] text-center"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-zinc-50 dark:bg-[#0e0f13] border-t border-zinc-200 dark:border-white/[0.15] flex justify-end gap-2 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="px-4 py-2 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] rounded-xl text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/50 text-white font-semibold rounded-xl transition-colors flex items-center gap-1.5 text-xs cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang tạo...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Lưu lịch dạy
                </>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
