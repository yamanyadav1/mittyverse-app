import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api, apiUpload, type UploadFile } from '@/services/api/client';
import type { Project, Visibility } from '@/types/models';

export interface CreateProjectInput {
  title: string;
  description: string;
  techStack: string[];
  repoUrl?: string | null;
  demoUrl?: string | null;
  visibility: Visibility;
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    /** Creates the project, then uploads its photo (if one was picked). */
    mutationFn: async ({ cover, ...input }: CreateProjectInput & { cover?: UploadFile | null }) => {
      const project = await api.post<Project>('/projects', input);
      return cover ? apiUpload<Project>(`/projects/${project.id}/cover`, cover) : project;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['profile'] }),
  });
}

export const VISIBILITY_OPTIONS: { value: Visibility; label: string }[] = [
  { value: 'PUBLIC', label: 'Public' },
  { value: 'MENTORS', label: 'My Mentors' },
  { value: 'PRIVATE', label: 'Only me' },
];

export const VISIBILITY_META = {
  PUBLIC: { icon: 'earth-outline', label: 'Public', hint: 'Visible to everyone in the app' },
  MENTORS: { icon: 'people-outline', label: 'My Mentors', hint: 'Only you and your mentors' },
  PRIVATE: { icon: 'lock-closed-outline', label: 'Only me', hint: 'Only you can see this' },
} as const;
