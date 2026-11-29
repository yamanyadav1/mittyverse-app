import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth';
import { api, apiUpload, type UploadFile } from '@/services/api/client';
import { queryKeys } from '@/services/api/queryKeys';
import type { Batch, Profile, StudentListItem, User } from '@/types/models';

export function useProfile(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.profile(id ?? ''),
    queryFn: () => api.get<Profile>(`/users/${id}/profile`),
    enabled: !!id,
  });
}

export function useStudents(search = '') {
  return useQuery({
    queryKey: queryKeys.students(search),
    queryFn: () =>
      api.get<StudentListItem[]>(`/users/students?search=${encodeURIComponent(search)}`),
  });
}

export type UpdateProfileInput = Partial<
  Pick<
    User,
    'name' | 'headline' | 'bio' | 'location' | 'skills' | 'linkedinUrl' | 'githubUrl' | 'websiteUrl'
  >
>;

export function useUpdateProfile() {
  const qc = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => api.patch<User>('/users/me', input),
    onSuccess: (user) => {
      setUser(user);
      void qc.invalidateQueries({ queryKey: queryKeys.profile(user.id) });
    },
  });
}

export function useUploadAvatar() {
  const qc = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: (file: UploadFile) => apiUpload<User>('/users/me/avatar', file),
    onSuccess: (user) => {
      setUser(user);
      void qc.invalidateQueries({ queryKey: queryKeys.profile(user.id) });
    },
  });
}

export function useUploadCover() {
  const qc = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: (file: UploadFile) => apiUpload<User>('/users/me/cover', file),
    onSuccess: (user) => {
      setUser(user);
      void qc.invalidateQueries({ queryKey: queryKeys.profile(user.id) });
    },
  });
}

export function useBatches() {
  return useQuery({ queryKey: ['batches'], queryFn: () => api.get<Batch[]>('/batches') });
}

export function useCreateBatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => api.post<Batch>('/batches', { name }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['batches'] }),
  });
}

export function useSetStudentBatch(studentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (batchId: string | null) =>
      api.patch<User>(`/users/${studentId}/batch`, { batchId }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.profile(studentId) });
      void qc.invalidateQueries({ queryKey: ['students'] });
    },
  });
}

/** Students in one batch (the batch page). */
export function useBatchStudents(batchId?: string) {
  return useQuery({
    queryKey: ['students', 'batch', batchId],
    queryFn: () =>
      api.get<StudentListItem[]>(`/users/students?batchId=${encodeURIComponent(batchId!)}`),
    enabled: !!batchId,
  });
}

/** Put a student into a batch, or take them out (null), from any list. */
export function useMoveStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ studentId, batchId }: { studentId: string; batchId: string | null }) =>
      api.patch<User>(`/users/${studentId}/batch`, { batchId }),
    onSuccess: (_data, { studentId }) => {
      void qc.invalidateQueries({ queryKey: ['students'] });
      void qc.invalidateQueries({ queryKey: ['batches'] });
      void qc.invalidateQueries({ queryKey: queryKeys.profile(studentId) });
    },
  });
}
