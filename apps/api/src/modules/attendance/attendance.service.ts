import { prisma } from '../../lib/prisma.ts';
import { ApiError } from '../../utils/ApiError.ts';
import type { ByDateQuery, MarkAttendanceInput, RangeQuery } from './attendance.schema.ts';

const toDate = (d: string) => new Date(`${d}T00:00:00.000Z`);

export const attendanceService = {
  /** Bulk upsert: one call marks a whole class for a day. Re-submitting updates it. */
  async mark(mentorId: string, { date, records, clear }: MarkAttendanceInput) {
    const day = toDate(date);
    if (clear.length) {
      await prisma.attendance.deleteMany({ where: { date: day, studentId: { in: clear } } });
    }
    if (!records.length) return { date, saved: 0, cleared: clear.length };
    const ids = [...new Set(records.map((r) => r.studentId))];
    const count = await prisma.user.count({ where: { id: { in: ids }, role: 'STUDENT' } });
    if (count !== ids.length) throw ApiError.badRequest('One or more students were not found');

    await prisma.$transaction(
      records.map(({ studentId, status, note }) =>
        prisma.attendance.upsert({
          where: { studentId_date: { studentId, date: day } },
          create: { studentId, date: day, status, note, markedById: mentorId },
          update: { status, note, markedById: mentorId },
        }),
      ),
    );
    return { date, saved: records.length, cleared: clear.length };
  },

  /** Students list for a day with their status (null = not marked yet). */
  async forDate({ date, batchId }: ByDateQuery) {
    const day = toDate(date);
    const students = await prisma.user.findMany({
      where: { role: 'STUDENT', ...(batchId ? { batchId } : {}) },
      select: {
        id: true,
        name: true,
        avatarUrl: true,
        attendance: { where: { date: day }, select: { status: true, note: true } },
      },
      orderBy: { name: 'asc' },
    });
    return students.map(({ attendance, ...s }) => ({
      ...s,
      status: attendance[0]?.status ?? null,
      note: attendance[0]?.note ?? null,
    }));
  },

  async forStudent(studentId: string, { from, to }: RangeQuery) {
    const records = await prisma.attendance.findMany({
      where: {
        studentId,
        date: { ...(from ? { gte: toDate(from) } : {}), ...(to ? { lte: toDate(to) } : {}) },
      },
      select: { id: true, date: true, status: true, note: true },
      orderBy: { date: 'desc' },
    });
    const total = records.length;
    const attended = records.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
    return {
      summary: {
        total,
        present: records.filter((r) => r.status === 'PRESENT').length,
        late: records.filter((r) => r.status === 'LATE').length,
        absent: records.filter((r) => r.status === 'ABSENT').length,
        excused: records.filter((r) => r.status === 'EXCUSED').length,
        percentage: total ? Math.round((attended / total) * 100) : 0,
      },
      records,
    };
  },
};
