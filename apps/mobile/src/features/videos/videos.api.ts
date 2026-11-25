import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api, apiUpload, type UploadFile } from '@/services/api/client';
import { queryKeys } from '@/services/api/queryKeys';
import type { Video } from '@/types/models';

export interface AddVideoInput {
  title: string;
  lessonId?: string;
  description?: string;
  /** Either a picked file or an external link (YouTube, Drive...). */
  file?: UploadFile | null;
  url?: string;
}

export function useAddVideo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ file, ...fields }: AddVideoInput) =>
      file ? apiUpload<Video>('/videos', file, fields) : api.post<Video>('/videos', fields),
    onSuccess: (_v, { lessonId }) => {
      void qc.invalidateQueries({ queryKey: queryKeys.lessons });
      if (lessonId) void qc.invalidateQueries({ queryKey: queryKeys.lesson(lessonId) });
    },
  });
}

/** YouTube / Vimeo / Drive links open in the browser; uploaded files play in-app. */
export const isExternalVideo = (url: string) =>
  /youtube\.com|youtu\.be|vimeo\.com|drive\.google\.com/.test(url);
