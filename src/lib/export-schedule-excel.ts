import ExcelJS from 'exceljs';
import {
  Session,
  ScheduleWorkSummary,
  formatCleanTimeString,
  getEndTime,
  getStudentColor,
  trunc1Dec,
} from '@/lib/utils';

export interface ScheduleExcelExportPayload {
  selectedMonth: string;
  teacherName: string;
  schedules: ScheduleWorkSummary[];
  sessions: Session[];
  includeStudents?: boolean;
}

const FONT_FAMILY = 'Segoe UI';

function normalizeHex(hex?: string, fallback = '#4F46E5'): string {
  const raw = (hex || '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(raw)) return `#${raw.toUpperCase()}`;
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`.toUpperCase();
  }
  return fallback.toUpperCase();
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = normalizeHex(hex).slice(1);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToArgb(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    'FF' +
    clamp(r).toString(16).padStart(2, '0') +
    clamp(g).toString(16).padStart(2, '0') +
    clamp(b).toString(16).padStart(2, '0')
  ).toUpperCase();
}

function toArgb(hex: string): string {
  return 'FF' + normalizeHex(hex).slice(1);
}

/** Blend a hex color toward white (ratio 0 = original color, 1 = pure white). */
function mixWithWhite(hex: string, whiteRatio: number): string {
  const [r, g, b] = hexToRgb(hex);
  return rgbToArgb(
    r + (255 - r) * whiteRatio,
    g + (255 - g) * whiteRatio,
    b + (255 - b) * whiteRatio
  );
}

/** Darken a hex color toward deep slate so white text has high contrast. */
function darkenForHeader(hex: string, factor = 0.42): string {
  const [r, g, b] = hexToRgb(hex);
  const dr = r * factor + 15 * (1 - factor) * 0.55;
  const dg = g * factor + 23 * (1 - factor) * 0.55;
  const db = b * factor + 42 * (1 - factor) * 0.55;
  return rgbToArgb(dr, dg, db);
}

/** Darken a hex color enough to be crisp foreground text on a pastel tint. */
function darkenForText(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const scale = luminance > 0.6 ? 0.48 : luminance > 0.45 ? 0.62 : 0.72;
  return rgbToArgb(r * scale, g * scale, b * scale);
}

function sanitizeSheetName(rawName: string, usedNames: Set<string>): string {
  const cleaned = (rawName || 'Lịch dạy')
    .replace(/[\\/?*[\]:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^'+|'+$/g, '');

  const base = (cleaned || 'Lịch dạy').slice(0, 31).trim();
  let candidate = base;
  let counter = 2;

  while (usedNames.has(candidate.toLowerCase())) {
    const suffix = ` (${counter})`;
    candidate = `${base.slice(0, 31 - suffix.length).trim()}${suffix}`;
    counter++;
  }

  usedNames.add(candidate.toLowerCase());
  return candidate;
}

function escapeSheetRef(sheetName: string): string {
  return `'${sheetName.replace(/'/g, "''")}'`;
}

function formatMonthLabel(monthStr: string): string {
  const parts = (monthStr || '').split('-');
  if (parts.length !== 2) return monthStr || '';
  const m = parseInt(parts[1], 10);
  const y = parts[0];
  return `Tháng ${isNaN(m) ? parts[1] : m}/${y}`;
}

function formatDateShort(dateStr: string): string {
  if (!dateStr) return '';
  const clean = String(dateStr).trim().split(/[T ]/)[0];
  const parts = clean.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatDateDayMonth(dateStr: string): string {
  if (!dateStr) return '';
  const clean = String(dateStr).trim().split(/[T ]/)[0];
  const parts = clean.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}`;
}

function formatDisplayTeacher(teacherName: string): string {
  const trimmed = (teacherName || '').trim();
  if (!trimmed || trimmed.toUpperCase() === 'ADMIN') return 'Hùng';
  return trimmed;
}

function formatStatusLabel(status: string): 'Đã làm' | 'Chưa làm' | 'Hủy' {
  if (status === 'Đã làm' || status === 'Đã dạy') return 'Đã làm';
  if (status === 'Hủy') return 'Hủy';
  return 'Chưa làm';
}

function formatAttendanceText(s: Session): string {
  const count = Number(s.student_count ?? 1);
  const orig = Number(s.original_student_count ?? count);
  const absent = Array.isArray(s.absent_students) ? s.absent_students.filter(Boolean) : [];

  if (orig > 1) {
    const base = `${count}/${orig} HS`;
    if (absent.length > 0) return `${base} (Vắng: ${absent.join(', ')})`;
    return base;
  }
  if (absent.length > 0) return `Vắng: ${absent.join(', ')}`;
  return `${count} HS`;
}

function applyCanvasBackground(
  ws: ExcelJS.Worksheet,
  maxRow: number,
  maxCol: number,
  bgArgb: string
) {
  const fill: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: bgArgb },
  };

  for (let r = 1; r <= maxRow; r++) {
    const row = ws.getRow(r);
    for (let c = 1; c <= maxCol; c++) {
      const cell = row.getCell(c);
      if (!cell.fill || (cell.fill as ExcelJS.FillPattern).pattern === 'none') {
        cell.fill = fill;
      }
    }
  }
}

function styleKpiCard(
  ws: ExcelJS.Worksheet,
  startCol: number,
  endCol: number,
  startRow: number,
  opts: {
    label: string;
    value: string | number;
    numFmt?: string;
    subtext: string;
    bgArgb: string;
    accentArgb: string;
    borderArgb: string;
    valueTextArgb: string;
  }
) {
  ws.mergeCells(startRow, startCol, startRow, endCol);
  ws.mergeCells(startRow + 1, startCol, startRow + 1, endCol);
  ws.mergeCells(startRow + 2, startCol, startRow + 2, endCol);

  const fill: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: opts.bgArgb },
  };
  const sideBorder: Partial<ExcelJS.Border> = { style: 'thin', color: { argb: opts.borderArgb } };
  const topBorder: Partial<ExcelJS.Border> = { style: 'medium', color: { argb: opts.accentArgb } };

  for (let r = startRow; r <= startRow + 2; r++) {
    for (let c = startCol; c <= endCol; c++) {
      const cell = ws.getCell(r, c);
      cell.fill = fill;
      cell.border = {
        top: r === startRow ? topBorder : undefined,
        bottom: r === startRow + 2 ? sideBorder : undefined,
        left: c === startCol ? sideBorder : undefined,
        right: c === endCol ? sideBorder : undefined,
      };
    }
  }

  const labelCell = ws.getCell(startRow, startCol);
  labelCell.value = opts.label.toUpperCase();
  labelCell.font = {
    name: FONT_FAMILY,
    size: 8.5,
    bold: true,
    color: { argb: 'FF64748B' },
  };
  labelCell.alignment = { vertical: 'bottom', horizontal: 'left', indent: 1 };

  const valCell = ws.getCell(startRow + 1, startCol);
  valCell.value = opts.value;
  if (opts.numFmt) valCell.numFmt = opts.numFmt;
  valCell.font = {
    name: FONT_FAMILY,
    size: 14,
    bold: true,
    color: { argb: opts.valueTextArgb },
  };
  valCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  const subCell = ws.getCell(startRow + 2, startCol);
  subCell.value = opts.subtext;
  subCell.font = {
    name: FONT_FAMILY,
    size: 8.5,
    color: { argb: 'FF475569' },
  };
  subCell.alignment = { vertical: 'top', horizontal: 'left', indent: 1 };
}

function styleStatusCell(cell: ExcelJS.Cell, status: string) {
  const normalized = formatStatusLabel(status);
  cell.value = normalized;
  cell.alignment = { vertical: 'middle', horizontal: 'center' };

  if (normalized === 'Đã làm') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
    cell.font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: 'FF065F46' } };
  } else if (normalized === 'Hủy') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFECACA' } };
    cell.font = {
      name: FONT_FAMILY,
      size: 9.5,
      bold: true,
      strike: true,
      color: { argb: 'FF991B1B' },
    };
  } else {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
    cell.font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: 'FF92400E' } };
  }
}

function styleScheduleTypeCell(cell: ExcelJS.Cell, loaiHinh?: string) {
  const isTemp = loaiHinh === 'tam_thoi';
  cell.value = isTemp ? 'Tạm thời' : 'Cố định';
  cell.alignment = { vertical: 'middle', horizontal: 'center' };
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: isTemp ? 'FFFFEDD5' : 'FFE0E7FF' },
  };
  cell.font = {
    name: FONT_FAMILY,
    size: 9,
    bold: true,
    color: { argb: isTemp ? 'FF9A3412' : 'FF3730A3' },
  };
}

function applyTableRowBorder(
  row: ExcelJS.Row,
  startCol: number,
  endCol: number,
  borderArgb = 'FFE2E8F0',
  outerArgb = 'FFCBD5E1'
) {
  for (let c = startCol; c <= endCol; c++) {
    const cell = row.getCell(c);
    const existingLeft = cell.border?.left;
    cell.border = {
      top: { style: 'thin', color: { argb: borderArgb } },
      bottom: { style: 'thin', color: { argb: borderArgb } },
      left: existingLeft || {
        style: 'thin',
        color: { argb: c === startCol ? outerArgb : borderArgb },
      },
      right: {
        style: 'thin',
        color: { argb: c === endCol ? outerArgb : borderArgb },
      },
    };
  }
}

/** Paint the entire cancelled row with red background, red crossed-out text, and red borders. */
function applyCancelledRowStyle(
  row: ExcelJS.Row,
  startCol: number,
  endCol: number,
  statusCol: number,
  accentCol?: number
) {
  for (let c = startCol; c <= endCol; c++) {
    const cell = row.getCell(c);
    const isStatus = c === statusCol;
    const prevFont = cell.font || {};
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: isStatus ? 'FFFECACA' : 'FFFEE2E2' },
    };
    cell.font = {
      ...prevFont,
      name: FONT_FAMILY,
      size: prevFont.size || 9.5,
      bold: isStatus || Boolean(prevFont.bold),
      strike: true,
      color: { argb: isStatus ? 'FF991B1B' : 'FFB91C1C' },
    };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFFCA5A5' } },
      bottom: { style: 'thin', color: { argb: 'FFFCA5A5' } },
      left:
        accentCol && c === accentCol
          ? { style: 'thick', color: { argb: 'FFDC2626' } }
          : { style: 'thin', color: { argb: c === startCol ? 'FFF87171' : 'FFFCA5A5' } },
      right: { style: 'thin', color: { argb: c === endCol ? 'FFF87171' : 'FFFCA5A5' } },
    };
  }
}

export async function generateScheduleExcelBuffer(
  payload: ScheduleExcelExportPayload
): Promise<Buffer> {
  const { selectedMonth, teacherName, schedules, sessions, includeStudents = false } = payload;
  const displayTeacher = formatDisplayTeacher(teacherName);
  const monthLabel = formatMonthLabel(selectedMonth);
  const now = new Date();
  const exportedDate = `${String(now.getDate()).padStart(2, '0')}/${String(
    now.getMonth() + 1
  ).padStart(2, '0')}/${now.getFullYear()}`;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = displayTeacher;
  workbook.created = now;
  workbook.modified = now;

  // Map each schedule name to a valid unique worksheet name
  const usedSheetNames = new Set<string>(['tổng hợp']);
  const scheduleSheetNames = new Map<string, string>();
  const scheduleColorMap = new Map<string, string>();

  schedules.forEach((sched) => {
    const sheetName = sanitizeSheetName(sched.name, usedSheetNames);
    scheduleSheetNames.set(sched.name, sheetName);
    scheduleColorMap.set(
      sched.name.trim().toLowerCase(),
      normalizeHex(sched.color || getStudentColor(sched.name))
    );
  });

  // Sort all sessions chronologically for the master schedule table
  const sortedAllSessions = [...sessions].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    const tA = formatCleanTimeString(a.time);
    const tB = formatCleanTimeString(b.time);
    if (tA !== tB) return tA.localeCompare(tB);
    return (a.job_name || a.student_name || '').localeCompare(
      b.job_name || b.student_name || ''
    );
  });

  const totalSessions = sortedAllSessions.length;
  let completedSessions = 0;
  let pendingSessions = 0;
  let cancelledSessions = 0;
  let totalHours = 0;
  let totalEarned = 0;
  let totalProjected = 0;

  sortedAllSessions.forEach((s) => {
    const st = formatStatusLabel(s.status);
    const price = Number(s.price) || 0;
    const dur = Number(s.duration) || 0;
    if (st === 'Đã làm') {
      completedSessions++;
      totalEarned += price;
    } else if (st === 'Hủy') {
      cancelledSessions++;
    } else {
      pendingSessions++;
    }
    if (st !== 'Hủy') {
      totalProjected += price;
      totalHours += dur;
    }
  });

  const completionPct =
    totalSessions > 0 ? Number(trunc1Dec((completedSessions / totalSessions) * 100)) : 0;

  // =========================================================================
  // SHEET 1: MAIN OVERVIEW + ALL SCHEDULES ("Tổng hợp")
  // =========================================================================
  const mainSheet = workbook.addWorksheet('Tổng hợp', {
    properties: { tabColor: { argb: 'FF4F46E5' } },
    views: [{ showGridLines: false }],
    pageSetup: {
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 },
    },
  });

  const mainWidths = includeStudents
    ? [3, 6, 23, 13, 22, 16, 11, 12, 20, 14, 14, 17, 17, 3]
    : [3, 6, 23, 13, 22, 16, 11, 13, 16, 12, 14, 17, 17, 3];
  mainWidths.forEach((w, idx) => {
    mainSheet.getColumn(idx + 1).width = w;
  });

  // Row 1: Top canvas margin
  mainSheet.getRow(1).height = 10;

  // Rows 2-3: Hero Banner (B2:M3)
  mainSheet.mergeCells('B2:M2');
  mainSheet.mergeCells('B3:M3');
  mainSheet.getRow(2).height = 32;
  mainSheet.getRow(3).height = 20;

  for (let r = 2; r <= 3; r++) {
    for (let c = 2; c <= 13; c++) {
      mainSheet.getCell(r, c).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1E1B4B' },
      };
    }
  }

  const mainTitle = mainSheet.getCell('B2');
  mainTitle.value = `LỊCH GIẢNG DẠY & CHẤM CÔNG — ${monthLabel.toUpperCase()}`;
  mainTitle.font = { name: FONT_FAMILY, size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
  mainTitle.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  const mainSub = mainSheet.getCell('B3');
  mainSub.value = `Giáo viên: ${displayTeacher}  ·  ${schedules.length} lịch dạy  ·  ${totalSessions} buổi (${trunc1Dec(totalHours)} giờ)  ·  Xuất ngày ${exportedDate}`;
  mainSub.font = { name: FONT_FAMILY, size: 9.5, color: { argb: 'FFC7D2FE' } };
  mainSub.alignment = { vertical: 'top', horizontal: 'left', indent: 1 };

  mainSheet.getRow(4).height = 10;

  // Rows 5-7: 4 KPI Cards across B:M (3 cols each)
  mainSheet.getRow(5).height = 18;
  mainSheet.getRow(6).height = 26;
  mainSheet.getRow(7).height = 18;

  styleKpiCard(mainSheet, 2, 4, 5, {
    label: 'Tổng số lịch dạy',
    value: `${schedules.length} lớp`,
    subtext: `${schedules.filter((s) => s.loai_hinh !== 'tam_thoi').length} cố định · ${schedules.filter((s) => s.loai_hinh === 'tam_thoi').length} tạm thời`,
    bgArgb: 'FFEEF2FF',
    accentArgb: 'FF4F46E5',
    borderArgb: 'FFC7D2FE',
    valueTextArgb: 'FF312E81',
  });

  styleKpiCard(mainSheet, 5, 7, 5, {
    label: 'Tổng số buổi',
    value: `${totalSessions} buổi`,
    subtext: `${trunc1Dec(totalHours)} giờ giảng dạy trong tháng`,
    bgArgb: 'FFF0F9FF',
    accentArgb: 'FF0284C7',
    borderArgb: 'FFBAE6FD',
    valueTextArgb: 'FF0C4A6E',
  });

  styleKpiCard(mainSheet, 8, 10, 5, {
    label: 'Đã hoàn thành',
    value: `${completedSessions} / ${totalSessions}`,
    subtext: `Tiến độ ${trunc1Dec(completionPct)}% · ${pendingSessions} chưa làm · ${cancelledSessions} hủy`,
    bgArgb: 'FFECFDF5',
    accentArgb: 'FF059669',
    borderArgb: 'FFA7F3D0',
    valueTextArgb: 'FF065F46',
  });

  styleKpiCard(mainSheet, 11, 13, 5, {
    label: 'Thu nhập thực nhận',
    value: totalEarned,
    numFmt: '#,##0 "₫"',
    subtext: `Dự kiến tháng: ${new Intl.NumberFormat('vi-VN').format(totalProjected)} ₫`,
    bgArgb: 'FFF5F3FF',
    accentArgb: 'FF7C3AED',
    borderArgb: 'FFDDD6FE',
    valueTextArgb: 'FF4C1D95',
  });

  mainSheet.getRow(8).height = 12;

  // Section 1 Title: Class Overview Table
  let curRow = 9;
  mainSheet.mergeCells(curRow, 2, curRow, 13);
  mainSheet.getRow(curRow).height = 24;
  const sec1Cell = mainSheet.getCell(curRow, 2);
  sec1Cell.value = '1. TỔNG QUAN TỪNG LỊCH DẠY (NHẤN VÀO TÊN LỚP ĐỂ MỞ SHEET CHI TIẾT)';
  sec1Cell.font = { name: FONT_FAMILY, size: 10, bold: true, color: { argb: 'FF1E293B' } };
  sec1Cell.alignment = { vertical: 'middle', horizontal: 'left' };

  // Section 1 Table Header
  curRow++;
  const summaryHeaderRow = mainSheet.getRow(curRow);
  summaryHeaderRow.height = 28;
  const summaryHeaders = [
    'STT',
    'Tên lớp / Lịch',
    'Loại lịch',
    'Ngày dạy',
    'Khung giờ',
    'Tổng buổi',
    'Đã làm',
    'Chưa làm',
    'Hủy',
    'Tiến độ',
    'Thực nhận',
    'Dự kiến',
  ];
  summaryHeaders.forEach((title, idx) => {
    const cell = summaryHeaderRow.getCell(idx + 2);
    cell.value = title;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF312E81' } };
    cell.font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = {
      vertical: 'middle',
      horizontal: idx === 1 || idx === 3 ? 'left' : idx >= 10 ? 'right' : 'center',
      indent: idx === 1 || idx === 3 ? 1 : 0,
    };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF312E81' } },
      bottom: { style: 'medium', color: { argb: 'FF4F46E5' } },
      left: { style: 'thin', color: { argb: 'FF4338CA' } },
      right: { style: 'thin', color: { argb: 'FF4338CA' } },
    };
  });

  const summaryStartRow = curRow + 1;

  schedules.forEach((sched, idx) => {
    curRow++;
    const row = mainSheet.getRow(curRow);
    row.height = 24;
    const isAlt = idx % 2 === 1;
    const rowBg = isAlt ? 'FFF8FAFC' : 'FFFFFFFF';
    const schedColor = normalizeHex(sched.color || getStudentColor(sched.name));
    const targetSheet = scheduleSheetNames.get(sched.name) || sched.name;
    const isAllCancelled = sched.totalShifts > 0 && sched.cancelledShifts === sched.totalShifts;

    for (let c = 2; c <= 13; c++) {
      const cell = row.getCell(c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rowBg } };
      cell.font = { name: FONT_FAMILY, size: 9.5, color: { argb: 'FF1E293B' } };
    }

    const sttCell = row.getCell(2);
    sttCell.value = idx + 1;
    sttCell.alignment = { vertical: 'middle', horizontal: 'center' };
    sttCell.font = { name: FONT_FAMILY, size: 9, color: { argb: 'FF64748B' } };

    const nameCell = row.getCell(3);
    nameCell.value = {
      formula: `HYPERLINK("#${escapeSheetRef(targetSheet)}!A1", "${sched.name.replace(/"/g, '""')}")`,
      result: sched.name,
    };
    nameCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: mixWithWhite(schedColor, 0.87) },
    };
    nameCell.font = {
      name: FONT_FAMILY,
      size: 10,
      bold: true,
      underline: true,
      color: { argb: darkenForText(schedColor) },
    };
    nameCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    nameCell.border = {
      left: { style: 'thick', color: { argb: toArgb(schedColor) } },
    };

    styleScheduleTypeCell(row.getCell(4), sched.loai_hinh);

    const daysCell = row.getCell(5);
    daysCell.value = sched.daysOfWeek.join(', ') || '-';
    daysCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1, wrapText: true };

    const timeCell = row.getCell(6);
    const cleanT = formatCleanTimeString(sched.time);
    timeCell.value = `${cleanT} (${trunc1Dec(sched.duration)}h)`;
    timeCell.alignment = { vertical: 'middle', horizontal: 'center' };

    const totalCell = row.getCell(7);
    totalCell.value = sched.totalShifts;
    totalCell.alignment = { vertical: 'middle', horizontal: 'center' };
    totalCell.font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: 'FF0F172A' } };

    const doneCell = row.getCell(8);
    doneCell.value = sched.completedShifts;
    doneCell.alignment = { vertical: 'middle', horizontal: 'center' };
    doneCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
    doneCell.font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: 'FF047857' } };

    const pendCell = row.getCell(9);
    pendCell.value = sched.pendingShifts;
    pendCell.alignment = { vertical: 'middle', horizontal: 'center' };
    if (sched.pendingShifts > 0) {
      pendCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFBEB' } };
      pendCell.font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: 'FFB45309' } };
    } else {
      pendCell.font = { name: FONT_FAMILY, size: 9.5, color: { argb: 'FF94A3B8' } };
    }

    const cancelCell = row.getCell(10);
    cancelCell.value = sched.cancelledShifts;
    cancelCell.alignment = { vertical: 'middle', horizontal: 'center' };
    if (sched.cancelledShifts > 0) {
      cancelCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
      cancelCell.font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: 'FFB91C1C' } };
    } else {
      cancelCell.font = { name: FONT_FAMILY, size: 9.5, color: { argb: 'FF94A3B8' } };
    }

    const pctNum = Number(trunc1Dec(sched.completionRate)) / 100;
    const pctCell = row.getCell(11);
    pctCell.value = pctNum;
    pctCell.numFmt = '0.0%';
    pctCell.alignment = { vertical: 'middle', horizontal: 'center' };
    pctCell.font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: 'FF334155' } };

    const earnedCell = row.getCell(12);
    earnedCell.value = sched.earnedIncome;
    earnedCell.numFmt = '#,##0 "₫"';
    earnedCell.alignment = { vertical: 'middle', horizontal: 'right' };
    earnedCell.font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: 'FF047857' } };

    const projCell = row.getCell(13);
    projCell.value = sched.projectedIncome;
    projCell.numFmt = '#,##0 "₫"';
    projCell.alignment = { vertical: 'middle', horizontal: 'right' };
    projCell.font = { name: FONT_FAMILY, size: 9.5, color: { argb: 'FF334155' } };

    if (isAllCancelled) {
      applyCancelledRowStyle(row, 2, 13, 10, 3);
    } else {
      applyTableRowBorder(row, 2, 13);
    }
  });

  const summaryEndRow = curRow;

  // Section 1 Total Row
  curRow++;
  const sumTotalRow = mainSheet.getRow(curRow);
  sumTotalRow.height = 26;
  for (let c = 2; c <= 13; c++) {
    const cell = sumTotalRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0E7FF' } };
    cell.font = { name: FONT_FAMILY, size: 10, bold: true, color: { argb: 'FF1E1B4B' } };
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF4F46E5' } },
      bottom: { style: 'medium', color: { argb: 'FF4F46E5' } },
      left: { style: 'thin', color: { argb: 'FFC7D2FE' } },
      right: { style: 'thin', color: { argb: 'FFC7D2FE' } },
    };
  }
  mainSheet.mergeCells(curRow, 2, curRow, 6);
  const sumLabel = sumTotalRow.getCell(2);
  sumLabel.value = `TỔNG CỘNG (${schedules.length} LỊCH DẠY)`;
  sumLabel.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  if (schedules.length > 0) {
    sumTotalRow.getCell(7).value = { formula: `SUM(G${summaryStartRow}:G${summaryEndRow})`, result: totalSessions };
    sumTotalRow.getCell(8).value = { formula: `SUM(H${summaryStartRow}:H${summaryEndRow})`, result: completedSessions };
    sumTotalRow.getCell(9).value = { formula: `SUM(I${summaryStartRow}:I${summaryEndRow})`, result: pendingSessions };
    sumTotalRow.getCell(10).value = { formula: `SUM(J${summaryStartRow}:J${summaryEndRow})`, result: cancelledSessions };
    sumTotalRow.getCell(11).value = completionPct / 100;
    sumTotalRow.getCell(11).numFmt = '0.0%';
    sumTotalRow.getCell(12).value = { formula: `SUM(L${summaryStartRow}:L${summaryEndRow})`, result: totalEarned };
    sumTotalRow.getCell(12).numFmt = '#,##0 "₫"';
    sumTotalRow.getCell(13).value = { formula: `SUM(M${summaryStartRow}:M${summaryEndRow})`, result: totalProjected };
    sumTotalRow.getCell(13).numFmt = '#,##0 "₫"';
  }
  [7, 8, 9, 10, 11].forEach((c) => {
    sumTotalRow.getCell(c).alignment = { vertical: 'middle', horizontal: 'center' };
  });
  [12, 13].forEach((c) => {
    sumTotalRow.getCell(c).alignment = { vertical: 'middle', horizontal: 'right' };
  });

  // Spacer between Section 1 & Section 2
  curRow++;
  mainSheet.getRow(curRow).height = 14;

  // Section 2 Title: Full Chronological Master Schedule
  curRow++;
  mainSheet.mergeCells(curRow, 2, curRow, 13);
  mainSheet.getRow(curRow).height = 24;
  const sec2Cell = mainSheet.getCell(curRow, 2);
  sec2Cell.value = `2. TOÀN BỘ LỊCH DẠY CHI TIẾT TRONG ${monthLabel.toUpperCase()} (${totalSessions} BUỔI)`;
  sec2Cell.font = { name: FONT_FAMILY, size: 10, bold: true, color: { argb: 'FF1E293B' } };
  sec2Cell.alignment = { vertical: 'middle', horizontal: 'left' };

  // Section 2 Table Header
  curRow++;
  const allHeaderRow = mainSheet.getRow(curRow);
  allHeaderRow.height = 28;

  if (includeStudents) {
    const allHeaders = [
      'STT',
      'Lớp / Lịch',
      'Ngày',
      'Thứ',
      'Khung giờ',
      'Số giờ',
      'Loại buổi',
      'Học sinh / Điểm danh',
      'Trạng thái',
      'Danh mục',
      'Học phí buổi',
      'Thực nhận',
    ];
    allHeaders.forEach((title, idx) => {
      const cell = allHeaderRow.getCell(idx + 2);
      cell.value = title;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
      cell.font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.alignment = {
        vertical: 'middle',
        horizontal: idx === 1 || idx === 7 ? 'left' : idx >= 10 ? 'right' : 'center',
        indent: idx === 1 || idx === 7 ? 1 : 0,
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF1E293B' } },
        bottom: { style: 'medium', color: { argb: 'FF475569' } },
        left: { style: 'thin', color: { argb: 'FF334155' } },
        right: { style: 'thin', color: { argb: 'FF334155' } },
      };
    });
  } else {
    // Default layout without Học sinh column: keep right edge aligned to M by merging J:K for Danh mục
    mainSheet.mergeCells(curRow, 10, curRow, 11);
    const headerDefs: { col: number; label: string; align: 'left' | 'center' | 'right' }[] = [
      { col: 2, label: 'STT', align: 'center' },
      { col: 3, label: 'Lớp / Lịch', align: 'left' },
      { col: 4, label: 'Ngày', align: 'center' },
      { col: 5, label: 'Thứ', align: 'center' },
      { col: 6, label: 'Khung giờ', align: 'center' },
      { col: 7, label: 'Số giờ', align: 'center' },
      { col: 8, label: 'Loại buổi', align: 'center' },
      { col: 9, label: 'Trạng thái', align: 'center' },
      { col: 10, label: 'Danh mục', align: 'center' },
      { col: 12, label: 'Học phí buổi', align: 'right' },
      { col: 13, label: 'Thực nhận', align: 'right' },
    ];
    for (let c = 2; c <= 13; c++) {
      const cell = allHeaderRow.getCell(c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
      cell.font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF1E293B' } },
        bottom: { style: 'medium', color: { argb: 'FF475569' } },
        left: { style: 'thin', color: { argb: 'FF334155' } },
        right: { style: 'thin', color: { argb: 'FF334155' } },
      };
    }
    headerDefs.forEach((h) => {
      const cell = allHeaderRow.getCell(h.col);
      cell.value = h.label;
      cell.alignment = {
        vertical: 'middle',
        horizontal: h.align,
        indent: h.align === 'left' ? 1 : 0,
      };
    });
  }

  const allStartRow = curRow + 1;
  let allPriceSum = 0;

  sortedAllSessions.forEach((s, idx) => {
    curRow++;
    const row = mainSheet.getRow(curRow);
    row.height = 22;
    const isAlt = idx % 2 === 1;
    const rowBg = isAlt ? 'FFF8FAFC' : 'FFFFFFFF';
    const className = (s.job_name || s.student_name || 'Công việc').trim();
    const classColor =
      scheduleColorMap.get(className.toLowerCase()) ||
      normalizeHex(s.color || getStudentColor(className));
    const st = formatStatusLabel(s.status);
    const isCancelled = st === 'Hủy';
    const price = Number(s.price) || 0;
    const earned = st === 'Đã làm' ? price : 0;
    const activePrice = isCancelled ? 0 : price;
    allPriceSum += activePrice;

    if (!includeStudents) {
      mainSheet.mergeCells(curRow, 10, curRow, 11);
    }

    for (let c = 2; c <= 13; c++) {
      const cell = row.getCell(c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rowBg } };
      cell.font = { name: FONT_FAMILY, size: 9.5, color: { argb: 'FF1E293B' } };
    }

    row.getCell(2).value = idx + 1;
    row.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' };
    row.getCell(2).font = { name: FONT_FAMILY, size: 9, color: { argb: 'FF64748B' } };

    const clsCell = row.getCell(3);
    clsCell.value = className;
    clsCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: mixWithWhite(classColor, 0.89) },
    };
    clsCell.font = {
      name: FONT_FAMILY,
      size: 9.5,
      bold: true,
      color: { argb: darkenForText(classColor) },
    };
    clsCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    clsCell.border = {
      left: { style: 'thick', color: { argb: toArgb(classColor) } },
    };

    row.getCell(4).value = formatDateShort(s.date);
    row.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };
    row.getCell(4).font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: 'FF0F172A' } };

    row.getCell(5).value = s.day_of_week || '';
    row.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };

    const cleanT = formatCleanTimeString(s.time);
    const dur = Number(s.duration) || 0;
    row.getCell(6).value = `${cleanT} - ${getEndTime(cleanT, dur)}`;
    row.getCell(6).alignment = { vertical: 'middle', horizontal: 'center' };

    const durCell = row.getCell(7);
    durCell.value = Number(trunc1Dec(dur));
    durCell.numFmt = '0.0"h"';
    durCell.alignment = { vertical: 'middle', horizontal: 'center' };

    styleScheduleTypeCell(row.getCell(8), s.loai_hinh || s.loai_hinh_lich);

    const statusCol = includeStudents ? 10 : 9;
    const catCol = includeStudents ? 11 : 10;

    if (includeStudents) {
      row.getCell(9).value = formatAttendanceText(s);
      row.getCell(9).alignment = { vertical: 'middle', horizontal: 'left', indent: 1, wrapText: true };
    }

    styleStatusCell(row.getCell(statusCol), s.status);

    row.getCell(catCol).value = s.income_category || s.category || 'Gia Sư';
    row.getCell(catCol).alignment = { vertical: 'middle', horizontal: 'center' };
    row.getCell(catCol).font = { name: FONT_FAMILY, size: 9, color: { argb: 'FF475569' } };

    const pCell = row.getCell(12);
    pCell.value = activePrice;
    pCell.numFmt = '#,##0 "₫"';
    pCell.alignment = { vertical: 'middle', horizontal: 'right' };

    const eCell = row.getCell(13);
    eCell.value = earned;
    eCell.numFmt = '#,##0 "₫"';
    eCell.alignment = { vertical: 'middle', horizontal: 'right' };
    eCell.font = {
      name: FONT_FAMILY,
      size: 9.5,
      bold: earned > 0,
      color: { argb: earned > 0 ? 'FF047857' : 'FF94A3B8' },
    };

    if (isCancelled) {
      applyCancelledRowStyle(row, 2, 13, statusCol, 3);
    } else {
      applyTableRowBorder(row, 2, 13);
    }
  });

  const allEndRow = curRow;

  // Section 2 Total Row
  curRow++;
  const allTotalRow = mainSheet.getRow(curRow);
  allTotalRow.height = 26;
  for (let c = 2; c <= 13; c++) {
    const cell = allTotalRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    cell.font = { name: FONT_FAMILY, size: 10, bold: true, color: { argb: 'FF0F172A' } };
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF334155' } },
      bottom: { style: 'medium', color: { argb: 'FF334155' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  }
  mainSheet.mergeCells(curRow, 2, curRow, 6);
  allTotalRow.getCell(2).value = `TỔNG CỘNG TOÀN BỘ LỊCH (${totalSessions} BUỔI)`;
  allTotalRow.getCell(2).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  if (sortedAllSessions.length > 0) {
    const mainStatusColLetter = includeStudents ? 'J' : 'I';
    allTotalRow.getCell(7).value = {
      formula: `SUMIF(${mainStatusColLetter}${allStartRow}:${mainStatusColLetter}${allEndRow},"<>Hủy",G${allStartRow}:G${allEndRow})`,
      result: Number(trunc1Dec(totalHours)),
    };
    allTotalRow.getCell(7).numFmt = '0.0"h"';
    allTotalRow.getCell(7).alignment = { vertical: 'middle', horizontal: 'center' };

    allTotalRow.getCell(12).value = { formula: `SUM(L${allStartRow}:L${allEndRow})`, result: allPriceSum };
    allTotalRow.getCell(12).numFmt = '#,##0 "₫"';
    allTotalRow.getCell(12).alignment = { vertical: 'middle', horizontal: 'right' };

    allTotalRow.getCell(13).value = { formula: `SUM(M${allStartRow}:M${allEndRow})`, result: totalEarned };
    allTotalRow.getCell(13).numFmt = '#,##0 "₫"';
    allTotalRow.getCell(13).alignment = { vertical: 'middle', horizontal: 'right' };
    allTotalRow.getCell(13).font = { name: FONT_FAMILY, size: 10, bold: true, color: { argb: 'FF065F46' } };
  }

  const mainFinalRow = curRow + 2;
  mainSheet.getRow(curRow + 1).height = 12;
  mainSheet.getRow(mainFinalRow).height = 12;
  applyCanvasBackground(mainSheet, mainFinalRow, 14, 'FFF1F5F9');

  // =========================================================================
  // SHEETS 2..N: ONE DEDICATED COLOR-THEMED SHEET PER SCHEDULE
  // =========================================================================
  schedules.forEach((sched) => {
    const sheetName = scheduleSheetNames.get(sched.name) || sched.name;
    const baseHex = normalizeHex(sched.color || getStudentColor(sched.name));
    const headerDark = darkenForHeader(baseHex, 0.42);
    const accentText = darkenForText(baseHex);
    const accentSolid = toArgb(baseHex);
    const softTint = mixWithWhite(baseHex, 0.88);
    const canvasTint = mixWithWhite(baseHex, 0.94);
    const zebraTint = mixWithWhite(baseHex, 0.96);
    const softBorder = mixWithWhite(baseHex, 0.65);

    const lastDataCol = includeStudents ? 11 : 10; // K (11) with students, J (10) default
    const lastCanvasCol = lastDataCol + 1;

    const ws = workbook.addWorksheet(sheetName, {
      properties: { tabColor: { argb: accentSolid } },
      views: [{ showGridLines: false }],
      pageSetup: {
        orientation: 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
        margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 },
      },
    });

    const widths = includeStudents
      ? [3, 6, 14, 13, 16, 12, 14, 24, 14, 17, 17, 3]
      : [3, 6, 15, 14, 18, 12, 15, 16, 18, 18, 3];
    widths.forEach((w, idx) => {
      ws.getColumn(idx + 1).width = w;
    });

    ws.getRow(1).height = 10;

    // Hero Banner (B2..titleEndCol + Back-to-Overview button on last 2 cols)
    const backStartCol = lastDataCol - 1;
    const titleEndCol = backStartCol - 1;
    ws.mergeCells(2, 2, 2, titleEndCol);
    ws.mergeCells(3, 2, 3, titleEndCol);
    ws.mergeCells(2, backStartCol, 3, lastDataCol);
    ws.getRow(2).height = 30;
    ws.getRow(3).height = 20;

    for (let r = 2; r <= 3; r++) {
      for (let c = 2; c <= lastDataCol; c++) {
        ws.getCell(r, c).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: headerDark },
        };
      }
    }

    const titleCell = ws.getCell(2, 2);
    titleCell.value = `LỊCH DẠY: ${sched.name.toUpperCase()} — ${monthLabel.toUpperCase()}`;
    titleCell.font = { name: FONT_FAMILY, size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
    titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

    const schedTypeLabel = sched.loai_hinh === 'tam_thoi' ? 'Lịch tạm thời' : 'Lịch cố định';
    const subCell = ws.getCell(3, 2);
    subCell.value = `${schedTypeLabel}  ·  ${sched.daysOfWeek.join(', ') || 'Linh hoạt'}  ·  ${formatCleanTimeString(sched.time)} (${trunc1Dec(sched.duration)}h)  ·  ${sched.income_category}  ·  GV: ${displayTeacher}`;
    subCell.font = { name: FONT_FAMILY, size: 9, color: { argb: 'FFE2E8F0' } };
    subCell.alignment = { vertical: 'top', horizontal: 'left', indent: 1 };

    const backCell = ws.getCell(2, backStartCol);
    backCell.value = {
      formula: `HYPERLINK("#'Tổng hợp'!A1", "← Về Tổng hợp")`,
      result: '← Về Tổng hợp',
    };
    backCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: softTint },
    };
    backCell.font = {
      name: FONT_FAMILY,
      size: 9.5,
      bold: true,
      underline: true,
      color: { argb: accentText },
    };
    backCell.alignment = { vertical: 'middle', horizontal: 'center' };
    for (let r = 2; r <= 3; r++) {
      for (let c = backStartCol; c <= lastDataCol; c++) {
        ws.getCell(r, c).border = {
          top: r === 2 ? { style: 'thin', color: { argb: headerDark } } : undefined,
          bottom: r === 3 ? { style: 'thin', color: { argb: headerDark } } : undefined,
          left: c === backStartCol ? { style: 'thin', color: { argb: headerDark } } : undefined,
          right: c === lastDataCol ? { style: 'thin', color: { argb: headerDark } } : undefined,
        };
      }
    }

    ws.getRow(4).height = 10;

    // 4 Colored KPI Cards (Rows 5-7)
    ws.getRow(5).height = 18;
    ws.getRow(6).height = 26;
    ws.getRow(7).height = 18;

    const schedHours = sched.sessions.reduce(
      (sum, s) => sum + (formatStatusLabel(s.status) === 'Hủy' ? 0 : Number(s.duration) || 0),
      0
    );

    const kpiRanges = includeStudents
      ? [
          [2, 4],
          [5, 6],
          [7, 8],
          [9, 11],
        ]
      : [
          [2, 4],
          [5, 6],
          [7, 8],
          [9, 10],
        ];

    styleKpiCard(ws, kpiRanges[0][0], kpiRanges[0][1], 5, {
      label: 'Tổng số buổi',
      value: `${sched.totalShifts} buổi`,
      subtext: includeStudents
        ? `${trunc1Dec(schedHours)} giờ · ${sched.student_count || 1} học sinh`
        : `${trunc1Dec(schedHours)} giờ giảng dạy`,
      bgArgb: softTint,
      accentArgb: accentSolid,
      borderArgb: softBorder,
      valueTextArgb: accentText,
    });

    styleKpiCard(ws, kpiRanges[1][0], kpiRanges[1][1], 5, {
      label: 'Đã hoàn thành',
      value: `${sched.completedShifts} / ${sched.totalShifts}`,
      subtext: `Tiến độ ${trunc1Dec(sched.completionRate)}%`,
      bgArgb: 'FFECFDF5',
      accentArgb: 'FF059669',
      borderArgb: 'FFA7F3D0',
      valueTextArgb: 'FF065F46',
    });

    styleKpiCard(ws, kpiRanges[2][0], kpiRanges[2][1], 5, {
      label: 'Chưa làm / Hủy',
      value: `${sched.pendingShifts} chưa làm`,
      subtext: `${sched.cancelledShifts} buổi hủy · Đơn giá ${new Intl.NumberFormat('vi-VN').format(sched.price)} ₫`,
      bgArgb: 'FFFFFBEB',
      accentArgb: 'FFD97706',
      borderArgb: 'FFFDE68A',
      valueTextArgb: 'FF92400E',
    });

    styleKpiCard(ws, kpiRanges[3][0], kpiRanges[3][1], 5, {
      label: 'Thu nhập thực nhận',
      value: sched.earnedIncome,
      numFmt: '#,##0 "₫"',
      subtext: `Dự kiến: ${new Intl.NumberFormat('vi-VN').format(sched.projectedIncome)} ₫`,
      bgArgb: 'FFFFFFFF',
      accentArgb: accentSolid,
      borderArgb: softBorder,
      valueTextArgb: 'FF065F46',
    });

    let rIdx = 8;
    ws.getRow(rIdx).height = 12;

    // Optional Multi-Student Tuition Breakdown Table (only when includeStudents is enabled)
    if (includeStudents && sched.student_breakdowns && sched.student_breakdowns.length > 1) {
      rIdx++;
      ws.mergeCells(rIdx, 2, rIdx, lastDataCol);
      ws.getRow(rIdx).height = 22;
      const stSecTitle = ws.getCell(rIdx, 2);
      stSecTitle.value = `HỌC PHÍ TỪNG HỌC SINH (${sched.student_breakdowns.length} HS)`;
      stSecTitle.font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: accentText } };
      stSecTitle.alignment = { vertical: 'middle', horizontal: 'left' };

      rIdx++;
      const stHeader = ws.getRow(rIdx);
      stHeader.height = 24;
      ws.mergeCells(rIdx, 3, rIdx, 4);
      ws.mergeCells(rIdx, 7, rIdx, 8);

      const stCols: { col: number; label: string; align: 'left' | 'center' | 'right' }[] = [
        { col: 2, label: 'STT', align: 'center' },
        { col: 3, label: 'Học sinh', align: 'left' },
        { col: 5, label: 'Đã học', align: 'center' },
        { col: 6, label: 'Số buổi nghỉ', align: 'center' },
        { col: 7, label: 'Ngày nghỉ', align: 'left' },
        { col: 9, label: 'Đơn giá / HS', align: 'right' },
        { col: 10, label: 'Tổng buổi lớp', align: 'center' },
        { col: 11, label: 'Thành tiền', align: 'right' },
      ];

      for (let c = 2; c <= lastDataCol; c++) {
        const cell = stHeader.getCell(c);
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: headerDark } };
        cell.font = { name: FONT_FAMILY, size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.border = {
          top: { style: 'thin', color: { argb: headerDark } },
          bottom: { style: 'medium', color: { argb: accentSolid } },
          left: { style: 'thin', color: { argb: headerDark } },
          right: { style: 'thin', color: { argb: headerDark } },
        };
      }
      stCols.forEach((sc) => {
        const cell = stHeader.getCell(sc.col);
        cell.value = sc.label;
        cell.alignment = {
          vertical: 'middle',
          horizontal: sc.align,
          indent: sc.align === 'left' ? 1 : 0,
        };
      });

      sched.student_breakdowns.forEach((st, stIdx) => {
        rIdx++;
        const stRow = ws.getRow(rIdx);
        stRow.height = 22;
        ws.mergeCells(rIdx, 3, rIdx, 4);
        ws.mergeCells(rIdx, 7, rIdx, 8);

        const bg = stIdx % 2 === 1 ? zebraTint : 'FFFFFFFF';
        for (let c = 2; c <= lastDataCol; c++) {
          stRow.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
          stRow.getCell(c).font = { name: FONT_FAMILY, size: 9.5, color: { argb: 'FF1E293B' } };
        }

        stRow.getCell(2).value = stIdx + 1;
        stRow.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' };

        stRow.getCell(3).value = st.name;
        stRow.getCell(3).font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
        stRow.getCell(3).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

        stRow.getCell(5).value = st.completedSessions;
        stRow.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };
        stRow.getCell(5).font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: 'FF047857' } };

        stRow.getCell(6).value = st.absentSessions;
        stRow.getCell(6).alignment = { vertical: 'middle', horizontal: 'center' };
        stRow.getCell(6).font = {
          name: FONT_FAMILY,
          size: 9.5,
          bold: st.absentSessions > 0,
          color: { argb: st.absentSessions > 0 ? 'FFB45309' : 'FF94A3B8' },
        };

        stRow.getCell(7).value =
          st.absentDates.length > 0 ? st.absentDates.map(formatDateDayMonth).join(', ') : '-';
        stRow.getCell(7).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

        stRow.getCell(9).value = st.pricePerStudent;
        stRow.getCell(9).numFmt = '#,##0 "₫"';
        stRow.getCell(9).alignment = { vertical: 'middle', horizontal: 'right' };

        stRow.getCell(10).value = st.totalSessions;
        stRow.getCell(10).alignment = { vertical: 'middle', horizontal: 'center' };

        stRow.getCell(11).value = st.totalFee;
        stRow.getCell(11).numFmt = '#,##0 "₫"';
        stRow.getCell(11).alignment = { vertical: 'middle', horizontal: 'right' };
        stRow.getCell(11).font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: 'FF047857' } };

        applyTableRowBorder(stRow, 2, lastDataCol, 'FFE2E8F0', softBorder);
      });

      rIdx++;
      ws.getRow(rIdx).height = 12;
    }

    // Sessions Detail Section Title
    rIdx++;
    ws.mergeCells(rIdx, 2, rIdx, lastDataCol);
    ws.getRow(rIdx).height = 22;
    const sessSecTitle = ws.getCell(rIdx, 2);
    sessSecTitle.value = `CHI TIẾT CÁC BUỔI DẠY (${sched.sessions.length} BUỔI)`;
    sessSecTitle.font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: accentText } };
    sessSecTitle.alignment = { vertical: 'middle', horizontal: 'left' };

    // Sessions Table Header
    rIdx++;
    const tblHeader = ws.getRow(rIdx);
    tblHeader.height = 28;
    const cols = includeStudents
      ? ['STT', 'Ngày', 'Thứ', 'Khung giờ', 'Số giờ', 'Loại buổi', 'Học sinh / Điểm danh', 'Trạng thái', 'Đơn giá', 'Thực nhận']
      : ['STT', 'Ngày', 'Thứ', 'Khung giờ', 'Số giờ', 'Loại buổi', 'Trạng thái', 'Đơn giá', 'Thực nhận'];

    cols.forEach((label, idx) => {
      const cell = tblHeader.getCell(idx + 2);
      cell.value = label;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: headerDark } };
      cell.font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
      const isLeftCol = includeStudents && idx === 6;
      const isRightCol = idx >= cols.length - 2;
      cell.alignment = {
        vertical: 'middle',
        horizontal: isLeftCol ? 'left' : isRightCol ? 'right' : 'center',
        indent: isLeftCol ? 1 : 0,
      };
      cell.border = {
        top: { style: 'thin', color: { argb: headerDark } },
        bottom: { style: 'medium', color: { argb: accentSolid } },
        left: { style: 'thin', color: { argb: headerDark } },
        right: { style: 'thin', color: { argb: headerDark } },
      };
    });

    const dataStartRow = rIdx + 1;
    let schedPriceActiveTotal = 0;

    const schedStatusCol = includeStudents ? 9 : 8;
    const schedPriceCol = includeStudents ? 10 : 9;
    const schedEarnedCol = includeStudents ? 11 : 10;

    sched.sessions.forEach((s, idx) => {
      rIdx++;
      const row = ws.getRow(rIdx);
      row.height = 23;
      const bg = idx % 2 === 1 ? zebraTint : 'FFFFFFFF';
      const st = formatStatusLabel(s.status);
      const isCancelled = st === 'Hủy';
      const dur = Number(s.duration) || 0;
      const price = Number(s.price) || 0;
      const activePrice = isCancelled ? 0 : price;
      const earned = st === 'Đã làm' ? price : 0;
      schedPriceActiveTotal += activePrice;

      for (let c = 2; c <= lastDataCol; c++) {
        row.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
        row.getCell(c).font = { name: FONT_FAMILY, size: 9.5, color: { argb: 'FF1E293B' } };
      }

      row.getCell(2).value = idx + 1;
      row.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' };
      row.getCell(2).font = { name: FONT_FAMILY, size: 9, color: { argb: 'FF64748B' } };

      row.getCell(3).value = formatDateShort(s.date);
      row.getCell(3).alignment = { vertical: 'middle', horizontal: 'center' };
      row.getCell(3).font = { name: FONT_FAMILY, size: 9.5, bold: true, color: { argb: 'FF0F172A' } };

      row.getCell(4).value = s.day_of_week || '';
      row.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };

      const cleanT = formatCleanTimeString(s.time);
      row.getCell(5).value = `${cleanT} - ${getEndTime(cleanT, dur)}`;
      row.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };

      const schedDurCell = row.getCell(6);
      schedDurCell.value = Number(trunc1Dec(dur));
      schedDurCell.numFmt = '0.0"h"';
      schedDurCell.alignment = { vertical: 'middle', horizontal: 'center' };

      styleScheduleTypeCell(row.getCell(7), s.loai_hinh || s.loai_hinh_lich);

      if (includeStudents) {
        row.getCell(8).value = formatAttendanceText(s);
        row.getCell(8).alignment = { vertical: 'middle', horizontal: 'left', indent: 1, wrapText: true };
      }

      styleStatusCell(row.getCell(schedStatusCol), s.status);

      const priceCell = row.getCell(schedPriceCol);
      priceCell.value = activePrice;
      priceCell.numFmt = '#,##0 "₫"';
      priceCell.alignment = { vertical: 'middle', horizontal: 'right' };

      const earnedCell = row.getCell(schedEarnedCol);
      earnedCell.value = earned;
      earnedCell.numFmt = '#,##0 "₫"';
      earnedCell.alignment = { vertical: 'middle', horizontal: 'right' };
      earnedCell.font = {
        name: FONT_FAMILY,
        size: 9.5,
        bold: earned > 0,
        color: { argb: earned > 0 ? 'FF047857' : 'FF94A3B8' },
      };

      if (isCancelled) {
        applyCancelledRowStyle(row, 2, lastDataCol, schedStatusCol);
      } else {
        applyTableRowBorder(row, 2, lastDataCol, 'FFE2E8F0', softBorder);
      }
    });

    const dataEndRow = rIdx;

    // Schedule Total Row
    rIdx++;
    const totalRow = ws.getRow(rIdx);
    totalRow.height = 26;
    for (let c = 2; c <= lastDataCol; c++) {
      const cell = totalRow.getCell(c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: softTint } };
      cell.font = { name: FONT_FAMILY, size: 10, bold: true, color: { argb: accentText } };
      cell.border = {
        top: { style: 'medium', color: { argb: accentSolid } },
        bottom: { style: 'medium', color: { argb: accentSolid } },
        left: { style: 'thin', color: { argb: softBorder } },
        right: { style: 'thin', color: { argb: softBorder } },
      };
    }

    ws.mergeCells(rIdx, 2, rIdx, 5);
    totalRow.getCell(2).value = `TỔNG CỘNG — ${sched.name.toUpperCase()} (${sched.sessions.length} BUỔI)`;
    totalRow.getCell(2).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

    if (sched.sessions.length > 0) {
      const schedStatusLetter = includeStudents ? 'I' : 'H';
      const schedPriceLetter = includeStudents ? 'J' : 'I';
      const schedEarnedLetter = includeStudents ? 'K' : 'J';

      totalRow.getCell(6).value = {
        formula: `SUMIF(${schedStatusLetter}${dataStartRow}:${schedStatusLetter}${dataEndRow},"<>Hủy",F${dataStartRow}:F${dataEndRow})`,
        result: Number(trunc1Dec(schedHours)),
      };
      totalRow.getCell(6).numFmt = '0.0"h"';
      totalRow.getCell(6).alignment = { vertical: 'middle', horizontal: 'center' };

      totalRow.getCell(schedPriceCol).value = {
        formula: `SUM(${schedPriceLetter}${dataStartRow}:${schedPriceLetter}${dataEndRow})`,
        result: schedPriceActiveTotal,
      };
      totalRow.getCell(schedPriceCol).numFmt = '#,##0 "₫"';
      totalRow.getCell(schedPriceCol).alignment = { vertical: 'middle', horizontal: 'right' };

      totalRow.getCell(schedEarnedCol).value = {
        formula: `SUM(${schedEarnedLetter}${dataStartRow}:${schedEarnedLetter}${dataEndRow})`,
        result: sched.earnedIncome,
      };
      totalRow.getCell(schedEarnedCol).numFmt = '#,##0 "₫"';
      totalRow.getCell(schedEarnedCol).alignment = { vertical: 'middle', horizontal: 'right' };
      totalRow.getCell(schedEarnedCol).font = { name: FONT_FAMILY, size: 10, bold: true, color: { argb: 'FF065F46' } };
    }

    const finalRow = rIdx + 2;
    ws.getRow(rIdx + 1).height = 12;
    ws.getRow(finalRow).height = 12;
    applyCanvasBackground(ws, finalRow, lastCanvasCol, canvasTint);
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
