import { NextRequest, NextResponse } from 'next/server';
import {
  generateScheduleExcelBuffer,
  ScheduleExcelExportPayload,
} from '@/lib/export-schedule-excel';

export const dynamic = 'force-dynamic';

function buildSafeFilename(teacherName: string, selectedMonth: string): string {
  const displayTeacher =
    !teacherName || teacherName.trim().toUpperCase() === 'ADMIN'
      ? 'Hung'
      : teacherName
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[đĐ]/g, 'd')
          .replace(/[^a-zA-Z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '') || 'GiaoVien';

  const safeMonth = (selectedMonth || 'schedule').replace(/[^0-9-]/g, '');
  return `Lich_Day_${displayTeacher}_${safeMonth}.xlsx`;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<ScheduleExcelExportPayload>;

    if (!body || !Array.isArray(body.schedules) || !Array.isArray(body.sessions)) {
      return NextResponse.json(
        { error: 'Thiếu dữ liệu lịch trình để xuất Excel.' },
        { status: 400 }
      );
    }

    const buffer = await generateScheduleExcelBuffer({
      selectedMonth: String(body.selectedMonth || ''),
      teacherName: String(body.teacherName || 'ADMIN'),
      schedules: body.schedules,
      sessions: body.sessions,
      includeStudents: Boolean(body.includeStudents),
    });

    const filename = buildSafeFilename(
      String(body.teacherName || 'ADMIN'),
      String(body.selectedMonth || '')
    );

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định khi xuất Excel.';
    console.error('[API /api/schedule/export] error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
