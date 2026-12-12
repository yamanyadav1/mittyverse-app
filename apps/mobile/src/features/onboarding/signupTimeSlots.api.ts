import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/services/api/client';

import type { SignupTimeSlots, Slot, TimeRange } from './onboarding.data';

const path = '/signup-time-slots';
const queryKey = ['signup-time-slots'] as const;

export function useSignupTimeSlots(enabled = true) {
  return useQuery({
    queryKey,
    queryFn: () => api.get<SignupTimeSlots>(path, { auth: false }),
    enabled,
    staleTime: 0,
  });
}

export function useSaveSignupTimeSlot(code: Slot) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (range: TimeRange) => api.put<TimeRange>(`${path}/${code}`, range),
    onSuccess: (range) => {
      qc.setQueryData<SignupTimeSlots>(queryKey, (old) => old && { ...old, [code]: range });
      void qc.invalidateQueries({ queryKey });
    },
  });
}
