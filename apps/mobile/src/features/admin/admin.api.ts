import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth';
import { api } from '@/services/api/client';
import type { Batch, Role, User, UserSummary } from '@/types/models';

export type PersonRole = Extract<Role, 'STUDENT' | 'MENTOR' | 'PARENT'>;

export interface AdminOverview {
  students: number;
  mentors: number;
  parents: number;
  batches: number;
  sessionsLast30Days: number;
  attendanceRate30Days: number | null;
  /** Paise. */
  feesDue: number;
  feesOverdue: number;
  studentsWithDues: number;
  submissionsToReview: number;
  recentUsers: (Pick<UserSummary, 'id' | 'name' | 'role' | 'avatarUrl'> & { createdAt: string })[];
  /** Classes running right now. */
  liveLessons?: {
    id: string;
    title: string;
    summary: string;
    topics: string[];
    subject: string | null;
    subjects: string[];
    date: string;
    startsAt: string;
    endsAt: string;
    mentor: { id: string; name: string; avatarUrl: string | null };
    batch: { name: string } | null;
  }[];
  recentLessons: {
    id: string;
    title: string;
    date: string;
    mentor: { id: string; name: string };
    batch: { name: string } | null;
  }[];
}

export interface AdminPerson {
  id: string;
  name: string;
  email: string;
  role: PersonRole;
  avatarUrl: string | null;
  createdAt: string;
  batch: Batch | null;
  _count: { lessons: number; children: number; parents: number };
}

type Person = Pick<User, 'id' | 'name' | 'avatarUrl'> & {
  email?: string;
  batch?: { name: string } | null;
};

export interface AdminPersonDetail {
  user: User & { parentCode?: string | null; grade?: string | null; school?: string | null };
  student?: {
    attendance: { rate: number | null; rate30Days: number | null; classes: number; absent: number };
    fees: { due: number; paid: number; paidUntil: string | null };
    parents: Person[];
    tasks: { total: number; submitted: number; checked: number };
    projects: number;
    gallery: number;
  };
  mentor?: {
    sessions: number;
    videos: number;
    attendanceMarked: number;
    recentSessions: { id: string; title: string; date: string; batch: { name: string } | null }[];
  };
  parent?: { children: Person[] };
}

/** True for the admin account (staff screens are shared with mentors). */
export const useIsAdmin = () => useAuthStore((s) => s.user?.role === 'ADMIN');

export function useAdminOverview() {
  return useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: () => api.get<AdminOverview>('/admin/overview'),
  });
}

export function useAdminPeople(role: PersonRole | 'ALL', search: string) {
  return useQuery({
    queryKey: ['admin', 'people', role, search],
    queryFn: () => {
      const params = new URLSearchParams();
      if (role !== 'ALL') params.set('role', role);
      if (search) params.set('search', search);
      return api.get<AdminPerson[]>(`/admin/users?${params}`);
    },
  });
}

export function useAdminPerson(id?: string) {
  return useQuery({
    queryKey: ['admin', 'person', id],
    queryFn: () => api.get<AdminPersonDetail>(`/admin/users/${id}`),
    enabled: !!id,
  });
}

export function useSetPassword(id: string) {
  return useMutation({
    mutationFn: (password: string) => api.patch(`/admin/users/${id}/password`, { password }),
  });
}

export function useDeletePerson() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/admin/users/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin'] }),
  });
}

export const ROLE_LABEL: Record<PersonRole, string> = {
  STUDENT: 'Student',
  MENTOR: 'Mentor',
  PARENT: 'Parent',
};
