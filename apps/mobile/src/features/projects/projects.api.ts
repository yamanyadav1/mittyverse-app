import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, apiUpload, type UploadFile } from '@/services/api/client';
import type { GalleryItem, Project, UserSummary, Visibility } from '@/types/models';

export interface ProjectInput {
  title: string;
  description: string;
  techStack: string[];
  repoUrl?: string | null;
  demoUrl?: string | null;
  visibility: Visibility;
}

/** A project with every photo uploaded to it. */
export interface ProjectDetail extends Project {
  user: UserSummary;
  images: GalleryItem[];
}

/** A photo on the project: the cover, or one uploaded to its gallery. */
export type ProjectPhoto =
  { kind: 'cover'; url: string } | { kind: 'image'; url: string; id: string };

export const MAX_PROJECT_PHOTOS = 10;

/** Cover first, then the other photos (videos are left out of the photo strip). */
export function projectPhotos(p: Pick<ProjectDetail, 'coverUrl' | 'images'>): ProjectPhoto[] {
  return [
    ...(p.coverUrl ? [{ kind: 'cover' as const, url: p.coverUrl }] : []),
    ...p.images
      .filter((i) => i.mediaType === 'IMAGE' && i.url !== p.coverUrl)
      .map((i) => ({ kind: 'image' as const, url: i.url, id: i.id })),
  ];
}

const projectKey = (id: string) => ['projects', id] as const;

export function useProject(id?: string) {
  return useQuery({
    queryKey: projectKey(id ?? ''),
    queryFn: () => api.get<ProjectDetail>(`/projects/${id}`),
    enabled: !!id,
  });
}

/** Everything that shows projects or photos must refresh after a change. */
function useRefreshProjects() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['profile'] }),
      qc.invalidateQueries({ queryKey: ['projects'] }),
      qc.invalidateQueries({ queryKey: ['gallery'] }),
    ]);
}

/** Uploads new photos: the first becomes the cover when there is none, the rest join the project. */
async function uploadPhotos(project: Project, photos: UploadFile[]) {
  let rest = photos;
  if (!project.coverUrl && photos[0]) {
    await apiUpload<Project>(`/projects/${project.id}/cover`, photos[0]);
    rest = photos.slice(1);
  }
  for (const file of rest) {
    await apiUpload<GalleryItem>('/gallery', file, { projectId: project.id });
  }
}

/**
 * Create (no id) or update a project, then upload any new photos and remove the ones
 * the student took out.
 */
export function useSaveProject() {
  const refresh = useRefreshProjects();
  return useMutation({
    mutationFn: async ({
      id,
      input,
      newPhotos,
      removed = [],
    }: {
      id?: string;
      input: ProjectInput;
      newPhotos: UploadFile[];
      removed?: ProjectPhoto[];
    }) => {
      const removesCover = removed.some((r) => r.kind === 'cover');
      let project = id
        ? await api.patch<Project>(`/projects/${id}`, {
            ...input,
            ...(removesCover ? { coverUrl: null } : {}),
          })
        : await api.post<Project>('/projects', input);
      for (const r of removed) {
        if (r.kind === 'image') await api.delete<void>(`/gallery/${r.id}`);
      }
      // If the cover was removed, promote the next remaining photo instead of leaving a gap.
      if (removesCover && id) {
        const detail = await api.get<ProjectDetail>(`/projects/${id}`);
        const next = detail.images.find((i) => i.mediaType === 'IMAGE');
        if (next) {
          project = await api.patch<Project>(`/projects/${id}`, { coverUrl: next.url });
          await api.delete<void>(`/gallery/${next.id}`);
        }
      }
      await uploadPhotos(project, newPhotos);
      return project;
    },
    onSuccess: refresh,
  });
}

export function useDeleteProject() {
  const refresh = useRefreshProjects();
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/projects/${id}`),
    onSuccess: refresh,
  });
}

export function useUpdateGalleryItem() {
  const refresh = useRefreshProjects();
  return useMutation({
    mutationFn: ({ id, caption }: { id: string; caption: string }) =>
      api.patch<GalleryItem>(`/gallery/${id}`, { caption: caption.trim() || null }),
    onSuccess: refresh,
  });
}

export function useDeleteGalleryItem() {
  const refresh = useRefreshProjects();
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/gallery/${id}`),
    onSuccess: refresh,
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
