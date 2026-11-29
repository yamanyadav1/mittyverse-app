import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, apiUpload, type UploadFile } from '@/services/api/client';
import { queryKeys } from '@/services/api/queryKeys';
import type { Page, Video } from '@/types/models';

export interface AddVideoInput {
  title: string;
  lessonId?: string;
  /** Lesson topic the video belongs to. */
  topic?: string;
  description?: string;
  /** Either a picked file or an external link (YouTube, Drive...). */
  file?: UploadFile | null;
  url?: string;
}

/** Latest videos from mentors (students only get their own batch's videos). */
export function useVideos(limit = 20) {
  return useQuery({
    queryKey: queryKeys.videoList(limit),
    queryFn: () => api.get<Page<Video>>(`/videos?limit=${limit}`),
    select: (page) => page.items,
  });
}

export function useAddVideo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ file, ...fields }: AddVideoInput) =>
      file ? apiUpload<Video>('/videos', file, fields) : api.post<Video>('/videos', fields),
    onSuccess: (_v, { lessonId }) => {
      void qc.invalidateQueries({ queryKey: queryKeys.lessons });
      void qc.invalidateQueries({ queryKey: queryKeys.videos });
      if (lessonId) void qc.invalidateQueries({ queryKey: queryKeys.lesson(lessonId) });
    },
  });
}

function useRefreshVideos() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: queryKeys.videos }),
      qc.invalidateQueries({ queryKey: queryKeys.lessons }),
    ]);
}

export interface UpdateVideoInput {
  title?: string;
  description?: string | null;
  topic?: string | null;
  /** Link videos only. */
  url?: string;
}

/** Mentors and the admin: fix a video's title, topic, description or link. */
export function useUpdateVideo(id: string) {
  const refresh = useRefreshVideos();
  return useMutation({
    mutationFn: (input: UpdateVideoInput) => api.patch<Video>(`/videos/${id}`, input),
    onSuccess: refresh,
  });
}

export function useDeleteVideo() {
  const refresh = useRefreshVideos();
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/videos/${id}`),
    onSuccess: refresh,
  });
}

/** YouTube / Vimeo / Drive links open in the browser; uploaded files play in-app. */
export const isExternalVideo = (url: string) =>
  /youtube\.com|youtu\.be|vimeo\.com|drive\.google\.com/.test(url);

/** Poster image for a video: its own thumbnail, or YouTube's for YouTube links. */
export function videoThumbnail(video: Pick<Video, 'url' | 'thumbnailUrl'>) {
  if (video.thumbnailUrl) return video.thumbnailUrl;
  const id = /(?:youtu\.be\/|v=|\/shorts\/|\/embed\/)([\w-]{11})/.exec(video.url)?.[1];
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
}
