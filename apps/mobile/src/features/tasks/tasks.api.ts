import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, apiUpload, type UploadFile } from '@/services/api/client';
import { queryKeys } from '@/services/api/queryKeys';
import type { LessonTask, TaskDetail, TaskItem, TaskSubmission } from '@/types/models';

export const taskKeys = {
  all: ['tasks'] as const,
  one: (id: string) => ['tasks', id] as const,
};

export function useTasks() {
  return useQuery({ queryKey: taskKeys.all, queryFn: () => api.get<TaskItem[]>('/tasks') });
}

export function useTask(id?: string) {
  return useQuery({
    queryKey: taskKeys.one(id ?? ''),
    queryFn: () => api.get<TaskDetail>(`/tasks/${id}`),
    enabled: !!id,
  });
}

/** Tasks show on sessions and the home screen too: refresh all of them. */
function useRefreshTasks() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: taskKeys.all }),
      qc.invalidateQueries({ queryKey: queryKeys.lessons }),
    ]);
}

export interface TaskInput {
  lessonId: string;
  title: string;
  details?: string;
  /** YYYY-MM-DD */
  dueDate?: string | null;
}

export function useCreateTask() {
  const refresh = useRefreshTasks();
  return useMutation({
    mutationFn: (input: TaskInput) => api.post<LessonTask>('/tasks', input),
    onSuccess: refresh,
  });
}

/** Mentors and the admin: fix a task's title, instructions or hand-in date. */
export function useUpdateTask(id: string) {
  const refresh = useRefreshTasks();
  return useMutation({
    mutationFn: (input: { title: string; details: string | null; dueDate: string | null }) =>
      api.patch<LessonTask>(`/tasks/${id}`, input),
    onSuccess: refresh,
  });
}

export function useDeleteTask() {
  const refresh = useRefreshTasks();
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/tasks/${id}`),
    onSuccess: refresh,
  });
}

/**
 * Hand in proof: uploads each photo/video one by one (with the note on the first call),
 * or just saves the note when there are no new files.
 */
export function useSubmitProof(taskId: string) {
  const refresh = useRefreshTasks();
  return useMutation({
    mutationFn: async ({ note, files }: { note: string; files: UploadFile[] }) => {
      let result: TaskSubmission | undefined;
      if (!files.length) {
        result = await api.post<TaskSubmission>(`/tasks/${taskId}/submission`, { note });
      }
      for (const [i, file] of files.entries()) {
        result = await apiUpload<TaskSubmission>(
          `/tasks/${taskId}/submission`,
          file,
          i === 0 ? { note } : {},
        );
      }
      return result!;
    },
    onSuccess: refresh,
  });
}

export function useRemoveProofFile() {
  const refresh = useRefreshTasks();
  return useMutation({
    mutationFn: (fileId: string) => api.delete<void>(`/tasks/files/${fileId}`),
    onSuccess: refresh,
  });
}

export function useWithdrawSubmission(taskId: string) {
  const refresh = useRefreshTasks();
  return useMutation({
    mutationFn: () => api.delete<void>(`/tasks/${taskId}/submission`),
    onSuccess: refresh,
  });
}

export function useReviewSubmission() {
  const refresh = useRefreshTasks();
  return useMutation({
    mutationFn: ({
      id,
      reviewed,
      feedback,
    }: {
      id: string;
      reviewed: boolean;
      feedback?: string | null;
    }) => api.patch<TaskSubmission>(`/tasks/submissions/${id}/review`, { reviewed, feedback }),
    onSuccess: refresh,
  });
}

export const openTask = (id: string) => ({ pathname: '/tasks/[id]' as const, params: { id } });
