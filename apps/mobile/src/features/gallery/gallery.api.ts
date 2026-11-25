import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { api, apiUpload, type UploadFile } from '@/services/api/client';
import { queryKeys } from '@/services/api/queryKeys';
import type { GalleryItem, Page } from '@/types/models';

export function useGallery(userId?: string, type?: 'IMAGE' | 'VIDEO') {
  return useInfiniteQuery({
    queryKey: queryKeys.gallery(userId, type),
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ limit: '30' });
      if (userId) params.set('userId', userId);
      if (type) params.set('type', type);
      if (pageParam) params.set('cursor', pageParam);
      return api.get<Page<GalleryItem>>(`/gallery?${params}`);
    },
    initialPageParam: '',
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    select: (data) => data.pages.flatMap((p) => p.items),
  });
}

/** Upload a photo or a video (the server detects which from the file type). */
export function useUploadMedia() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ file, caption }: { file: UploadFile; caption?: string }) =>
      apiUpload<GalleryItem>('/gallery', file, { caption }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['gallery'] });
      void qc.invalidateQueries({ queryKey: ['profile'] });
    },
  });
}
