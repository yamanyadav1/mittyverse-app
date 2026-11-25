import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/services/api/client';

export type SectionKind = 'experience' | 'education' | 'achievements';

/** Create (no id) or update (with id) an item in one profile section. */
export function useSaveSectionItem(kind: SectionKind) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id?: string } & Record<string, unknown>) =>
      id ? api.patch(`/users/me/${kind}/${id}`, body) : api.post(`/users/me/${kind}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['profile'] }),
  });
}

export function useDeleteSectionItem(kind: SectionKind) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/users/me/${kind}/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['profile'] }),
  });
}
