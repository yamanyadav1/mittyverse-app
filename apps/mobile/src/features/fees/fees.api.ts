import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/services/api/client';
import { queryKeys } from '@/services/api/queryKeys';
import type { Fee, FeeStatus, FeesReport, StudentFeeStatus } from '@/types/models';
import type { ChipTone } from '@/components/ui';
import { formatDate } from '@/utils/format';

export function useMyFees(enabled = true) {
  return useQuery({
    queryKey: queryKeys.myFees,
    queryFn: () => api.get<FeesReport>('/fees/me'),
    enabled,
  });
}

export function useStudentFees(studentId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.studentFees(studentId),
    queryFn: () => api.get<FeesReport>(`/fees/students/${studentId}`),
    enabled,
  });
}

export const FEE_TONE: Record<FeeStatus, ChipTone> = {
  PAID: 'success',
  PENDING: 'warning',
  OVERDUE: 'danger',
  WAIVED: 'info',
};

/** Mentors: every student's fee status (what is due, paid until when). */
export function useFeesOverview(search = '') {
  return useQuery({
    queryKey: ['fees', 'overview', search],
    queryFn: () =>
      api.get<StudentFeeStatus[]>(`/fees/overview?search=${encodeURIComponent(search)}`),
  });
}

export interface FeeInput {
  title: string;
  /** In paise. */
  amount: number;
  dueDate: string;
  periodStart: string | null;
  periodEnd: string | null;
  status: FeeStatus;
  reference?: string | null;
}

function useRefreshFees() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['fees'] });
}

/** Add a fee (no id) or change one. */
export function useSaveFee() {
  const refresh = useRefreshFees();
  return useMutation({
    mutationFn: ({ id, studentId, input }: { id?: string; studentId: string; input: FeeInput }) =>
      id
        ? api.patch<Fee>(`/fees/${id}`, input)
        : api.post<Fee>('/fees', { ...input, studentId, reference: input.reference || undefined }),
    onSuccess: refresh,
  });
}

/** Quick "mark paid / mark unpaid" from the list. */
export function useSetFeeStatus() {
  const refresh = useRefreshFees();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: FeeStatus }) =>
      api.patch<Fee>(`/fees/${id}`, { status }),
    onSuccess: refresh,
  });
}

export function useDeleteFee() {
  const refresh = useRefreshFees();
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/fees/${id}`),
    onSuccess: refresh,
  });
}

/** "1 Oct – 31 Dec 2026", or null when no period was set. */
export function feePeriod(fee: Pick<Fee, 'periodStart' | 'periodEnd'>) {
  const { periodStart: a, periodEnd: b } = fee;
  if (!a && !b) return null;
  const sameYear = a && b && a.slice(0, 4) === b.slice(0, 4);
  const start = a ? formatDate(a, sameYear ? { year: undefined } : {}) : '…';
  const end = b ? formatDate(b) : '…';
  return `${start} – ${end}`;
}
