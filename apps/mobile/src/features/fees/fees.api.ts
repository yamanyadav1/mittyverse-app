import { useQuery } from '@tanstack/react-query';

import { api } from '@/services/api/client';
import { queryKeys } from '@/services/api/queryKeys';
import type { FeeStatus, FeesReport } from '@/types/models';
import type { ChipTone } from '@/components/ui';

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
