import { prisma } from '../../lib/prisma.ts';
import { ApiError } from '../../utils/ApiError.ts';
import type { CreateFeeInput, FeesOverviewQuery, UpdateFeeInput } from './fees.schema.ts';

export const feesService = {
  async forStudent(studentId: string) {
    const fees = await prisma.fee.findMany({
      where: { studentId },
      orderBy: [{ dueDate: 'desc' }, { createdAt: 'desc' }],
    });
    const now = new Date();
    // Derive OVERDUE on read so the UI is always accurate without a cron job.
    const items = fees.map((f) =>
      f.status === 'PENDING' && f.dueDate < now ? { ...f, status: 'OVERDUE' as const } : f,
    );
    const sum = (filter: (f: (typeof items)[number]) => boolean) =>
      items.filter(filter).reduce((acc, f) => acc + f.amount, 0);
    return {
      summary: {
        total: sum(() => true),
        paid: sum((f) => f.status === 'PAID'),
        due: sum((f) => f.status === 'PENDING' || f.status === 'OVERDUE'),
        currency: 'INR',
      },
      items,
    };
  },

  async create({ periodStart, periodEnd, status, reference, ...input }: CreateFeeInput) {
    const student = await prisma.user.findFirst({
      where: { id: input.studentId, role: 'STUDENT' },
    });
    if (!student) throw ApiError.notFound('Student');
    return prisma.fee.create({
      data: {
        ...input,
        periodStart: toDay(periodStart),
        periodEnd: toDay(periodEnd),
        status: status ?? 'PENDING',
        reference,
        paidAt: status === 'PAID' ? new Date() : null,
      },
    });
  },

  async update(id: string, { periodStart, periodEnd, status, ...data }: UpdateFeeInput) {
    const fee = await prisma.fee.findUnique({ where: { id } });
    if (!fee) throw ApiError.notFound('Fee');
    return prisma.fee.update({
      where: { id },
      data: {
        ...data,
        ...(periodStart !== undefined ? { periodStart: toDay(periodStart) } : {}),
        ...(periodEnd !== undefined ? { periodEnd: toDay(periodEnd) } : {}),
        ...(status
          ? {
              status,
              // Keep the original payment date when only other details change.
              paidAt: status === 'PAID' ? (fee.paidAt ?? new Date()) : null,
            }
          : {}),
      },
    });
  },

  async remove(id: string) {
    const { count } = await prisma.fee.deleteMany({ where: { id } });
    if (!count) throw ApiError.notFound('Fee');
  },

  /** Mentors: every student with what they owe and until when they have paid. */
  async overview({ batchId, search }: FeesOverviewQuery) {
    const students = await prisma.user.findMany({
      where: {
        role: 'STUDENT',
        ...(batchId ? { batchId } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { name: 'asc' },
      take: 300,
      select: {
        id: true,
        name: true,
        avatarUrl: true,
        batch: { select: { id: true, name: true } },
        fees: {
          select: { amount: true, status: true, dueDate: true, periodEnd: true, paidAt: true },
        },
      },
    });
    const now = new Date();
    return students.map(({ fees, ...student }) => {
      const unpaid = fees.filter((f) => f.status === 'PENDING' || f.status === 'OVERDUE');
      const paid = fees.filter((f) => f.status === 'PAID');
      const latest = (dates: (Date | null)[]) =>
        dates.reduce<Date | null>((max, d) => (d && (!max || d > max) ? d : max), null);
      return {
        ...student,
        due: unpaid.reduce((n, f) => n + f.amount, 0),
        overdue: unpaid.some((f) => f.status === 'OVERDUE' || f.dueDate < now),
        /** End of the latest paid period. */
        paidUntil: latest(paid.map((f) => f.periodEnd)),
        lastPaidAt: latest(paid.map((f) => f.paidAt)),
        feeCount: fees.length,
      };
    });
  },
};

const toDay = (d?: string | null) => (d ? new Date(`${d}T00:00:00.000Z`) : null);
