import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/services/api/client';
import { queryKeys } from '@/services/api/queryKeys';
import type { Lesson, LessonDetail, Page } from '@/types/models';

export interface CreateLessonInput {
  date: string;
  title: string;
  summary: string;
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
