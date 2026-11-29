import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/services/api/client';
import { queryKeys } from '@/services/api/queryKeys';
import type {
  AttendanceReport,
  AttendanceStatus,
  DailyAttendanceRow,
  Holiday,
} from '@/types/models';

const range = (from?: string, to?: string) =>
  new URLSearchParams({ ...(from ? { from } : {}), ...(to ? { to } : {}) }).toString();

/** Without a range: all-time report. With a range: that month only. */
export function useMyAttendance(from?: string, to?: string) {
  return useQuery({
    queryKey: queryKeys.myAttendance(from, to),
    queryFn: () => api.get<AttendanceReport>(`/attendance/me?${range(from, to)}`),
  });
}

export function useHolidays(from?: string, to?: string) {
  return useQuery({
    queryKey: queryKeys.holidays(from, to),
    queryFn: () => api.get<Holiday[]>(`/holidays?${range(from, to)}`),
  });
}

export function useAddHoliday() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { date: string; name: string }) => api.post<Holiday>('/holidays', input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['holidays'] }),
  });
}

export function useRemoveHoliday() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/holidays/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['holidays'] }),
  });
}

export function useStudentAttendance(studentId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.studentAttendance(studentId),
    queryFn: () => api.get<AttendanceReport>(`/attendance/students/${studentId}`),
    enabled,
  });
}

/** Students and their status for one day, optionally only one batch. */
export function useDailyAttendance(date: string, batchId?: string | null) {
  return useQuery({
    queryKey: [...queryKeys.dailyAttendance(date), batchId ?? 'all'],
    queryFn: () =>
      api.get<DailyAttendanceRow[]>(
        `/attendance?date=${date}${batchId ? `&batchId=${encodeURIComponent(batchId)}` : ''}`,
      ),
  });
}

export interface MarkAttendanceInput {
  date: string;
  records: { studentId: string; status: AttendanceStatus }[];
  /** Students whose saved mark is taken off. */
  clear?: string[];
}

export function useMarkAttendance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: MarkAttendanceInput) =>
      api.post<{ saved: number; cleared?: number }>('/attendance', input),
    onSuccess: (_res, { date }) => {
      void qc.invalidateQueries({ queryKey: queryKeys.dailyAttendance(date) });
      void qc.invalidateQueries({ queryKey: ['attendance', 'student'] });
    },
  });
}
