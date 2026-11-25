import { prisma } from '../../lib/prisma.ts';
import { ApiError } from '../../utils/ApiError.ts';
import type { CreateFeeInput, UpdateFeeInput } from './fees.schema.ts';

export const feesService = {
  async forStudent(studentId: string) {
    const fees = await prisma.fee.findMany({ where: { studentId }, orderBy: { dueDate: 'desc' } });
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

  async create(input: CreateFeeInput) {
    const student = await prisma.user.findFirst({
      where: { id: input.studentId, role: 'STUDENT' },
    });
    if (!student) throw ApiError.notFound('Student');
    return prisma.fee.create({ data: input });
  },

  update(id: string, { status, reference }: UpdateFeeInput) {
    return prisma.fee.update({
      where: { id },
      data: { status, reference, paidAt: status === 'PAID' ? new Date() : null },
    });
  },
};
