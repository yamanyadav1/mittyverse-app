import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { useAuthStore, type OnboardingAnswers } from '@/features/auth';
import { api } from '@/services/api/client';

import { activeChildId, useChildStore } from './childStore';

export interface ChildSummary {
  id: string;
  name: string;
  avatarUrl: string | null;
  grade: string | null;
  school: string | null;
  batch: { id: string; name: string } | null;
  /** In paise. */
  feesDue: number;
  /** Share of classes attended in the last 30 days, null when nothing was marked. */
  attendanceRate: number | null;
}

export interface ParentCode {
  code: string;
  parents: { id: string; name: string; email: string }[];
}

export const parentKeys = {
  children: ['parents', 'children'] as const,
  code: ['parents', 'code'] as const,
};

const isParent = () => useAuthStore.getState().user?.role === 'PARENT';

export function useChildren() {
  const enabled = useAuthStore((s) => s.user?.role === 'PARENT');
  return useQuery({
    queryKey: parentKeys.children,
    queryFn: () => api.get<ChildSummary[]>('/parents/children'),
    enabled,
  });
}

/** The child currently shown in the parent app (null elsewhere or while loading). */
export function useActiveChild() {
  const childId = useChildStore((s) => s.childId);
  const children = useChildren();
  return children.data?.find((c) => c.id === childId) ?? null;
}

/** Show another child: everything on screen is reloaded for them. */
export function useSwitchChild() {
  const qc = useQueryClient();
  const setChildId = useChildStore((s) => s.setChildId);
  return useCallback(
    (id: string) => {
      if (id === activeChildId()) return;
      setChildId(id);
      // Child data is cached under the same keys as a student's own; start fresh.
      void qc.resetQueries({
        predicate: (q) => !['parents', 'me', 'notifications'].includes(String(q.queryKey[0])),
      });
    },
    [qc, setChildId],
  );
}

export function useLinkChild() {
  const qc = useQueryClient();
  const switchChild = useSwitchChild();
  return useMutation({
    mutationFn: (code: string) =>
      api.post<{ id: string; name: string }>('/parents/children', { code }),
    onSuccess: async (child) => {
      await qc.invalidateQueries({ queryKey: parentKeys.children });
      if (isParent()) switchChild(child.id);
    },
  });
}

export interface NewChildInput {
  name: string;
  email: string;
  password: string;
  emailOtp?: string;
  firebaseEmailToken?: string;
  emailVerificationToken?: string;
  /** YYYY-MM-DD; must be under 18. */
  dateOfBirth: string;
  grade?: string;
  school?: string;
  /** Answers from the same questions students see when they sign up. */
  onboarding?: Omit<OnboardingAnswers, 'dateOfBirth'>;
}

/** A parent creates the profile for a child under 18 (the child logs in with it). */
export function useCreateChild() {
  const qc = useQueryClient();
  const switchChild = useSwitchChild();
  return useMutation({
    mutationFn: (input: NewChildInput) =>
      api.post<{ id: string; name: string }>('/parents/children/new', input),
    onSuccess: async (child) => {
      await qc.invalidateQueries({ queryKey: parentKeys.children });
      if (isParent()) switchChild(child.id);
    },
  });
}

export function useUnlinkChild() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (childId: string) => api.delete<void>(`/parents/children/${childId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: parentKeys.children }),
  });
}

/** A student's own code for linking a parent, plus who is linked already. */
export function useParentCode() {
  return useQuery({
    queryKey: parentKeys.code,
    queryFn: () => api.get<ParentCode>('/parents/code'),
  });
}
