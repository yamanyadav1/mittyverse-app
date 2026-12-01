import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/services/api/client';
import { queryKeys } from '@/services/api/queryKeys';
import type { Lesson, LessonDetail, Page } from '@/types/models';

export interface CreateLessonInput {
  date: string;
  title: string;
  /** Optional: the server uses the first line of `content` (or the title). */
  summary?: string;
  content?: string;
  topics: string[];
  subjects?: string[];
  tasks: string[];
  startsAt?: string;
  endsAt?: string;
}

export function useLessons() {
  return useInfiniteQuery({
    queryKey: queryKeys.lessons,
    queryFn: ({ pageParam }) =>
      api.get<Page<Lesson>>(`/lessons?limit=20${pageParam ? `&cursor=${pageParam}` : ''}`),
    initialPageParam: '',
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    select: (data) => data.pages.flatMap((p) => p.items),
  });
}

export function useLesson(id: string) {
  return useQuery({
    queryKey: queryKeys.lesson(id),
    queryFn: () => api.get<LessonDetail>(`/lessons/${id}`),
    enabled: !!id,
  });
}

export function useCreateLesson() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateLessonInput) => api.post<Lesson>('/lessons', input),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.lessons }),
  });
}

/** Mentors and the admin: change a session. Tasks are left as they are. */
export function useUpdateLesson(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<Partial<CreateLessonInput>, 'tasks'>) =>
      api.patch<Lesson>(`/lessons/${id}`, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.lessons }),
  });
}

/** Mentors: delete a session with its videos and tasks. */
export function useDeleteLesson() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/lessons/${id}`),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.lessons }),
        qc.invalidateQueries({ queryKey: ['tasks'] }),
        qc.invalidateQueries({ queryKey: queryKeys.videos }),
      ]),
  });
}
