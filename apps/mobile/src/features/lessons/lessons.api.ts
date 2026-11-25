import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';

import { api } from '@/services/api/client';
import { queryKeys } from '@/services/api/queryKeys';
import type { Lesson, LessonDetail, Page } from '@/types/models';

export interface CreateLessonInput {
  date: string;
  title: string;
  summary: string;
  content?: string;
  topics: string[];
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

/** Tick / untick a lesson task. Updates the screen instantly, rolls back on error. */
export function useSetTaskDone() {
  const qc = useQueryClient();
  const patch = (taskId: string, done: boolean) => (lesson: Lesson) => ({
    ...lesson,
    tasks: lesson.tasks.map((t) => (t.id === taskId ? { ...t, done } : t)),
  });
  return useMutation({
    mutationFn: ({ taskId, done }: { taskId: string; done: boolean; lessonId: string }) =>
      api.put<{ taskId: string; done: boolean }>(`/lessons/tasks/${taskId}/done`, { done }),
    onMutate: async ({ taskId, done, lessonId }) => {
      await qc.cancelQueries({ queryKey: queryKeys.lessons });
      const list = qc.getQueryData<InfiniteData<Page<Lesson>>>(queryKeys.lessons);
      const detail = qc.getQueryData<LessonDetail>(queryKeys.lesson(lessonId));
      const apply = patch(taskId, done);
      if (list)
        qc.setQueryData<InfiniteData<Page<Lesson>>>(queryKeys.lessons, {
          ...list,
          pages: list.pages.map((p) => ({ ...p, items: p.items.map(apply) })),
        });
      if (detail)
        qc.setQueryData<LessonDetail>(queryKeys.lesson(lessonId), apply(detail) as LessonDetail);
      return { list, detail };
    },
    onError: (_e, { lessonId }, ctx) => {
      if (ctx?.list) qc.setQueryData(queryKeys.lessons, ctx.list);
      if (ctx?.detail) qc.setQueryData(queryKeys.lesson(lessonId), ctx.detail);
    },
  });
}

export function useCreateLesson() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateLessonInput) => api.post<Lesson>('/lessons', input),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.lessons }),
  });
}
