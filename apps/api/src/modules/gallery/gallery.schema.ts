import { z } from 'zod';

import { paginationQuery } from '../../utils/pagination.ts';

export const createGallerySchema = z.object({
  caption: z.string().trim().max(500).optional(),
  projectId: z.string().optional(),
});

export const updateGallerySchema = z.object({
  caption: z.string().trim().max(500).nullable(),
});

export const listGalleryQuery = paginationQuery.extend({
  userId: z.string().optional(),
  type: z.enum(['IMAGE', 'VIDEO']).optional(),
});

export type CreateGalleryInput = z.infer<typeof createGallerySchema>;
export type UpdateGalleryInput = z.infer<typeof updateGallerySchema>;
export type ListGalleryQuery = z.infer<typeof listGalleryQuery>;
