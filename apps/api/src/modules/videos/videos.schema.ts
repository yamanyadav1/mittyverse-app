import { z } from 'zod';

import { paginationQuery } from '../../utils/pagination.ts';

/** Either upload a file (multipart "file") or pass an external URL (YouTube, Drive...). */
export const createVideoSchema = z.object({
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().max(2000).optional(),
  url: z.url().optional(),
  batchId: z.string().optional(),
  /** Attach the video to a "today's work" lesson. */
  lessonId: z.string().optional(),
  /** One of the lesson's topics, so the session page can group videos by topic. */
  topic: z.string().trim().max(40).optional(),
});

export const listVideosQuery = paginationQuery.extend({ batchId: z.string().optional() });

export type CreateVideoInput = z.infer<typeof createVideoSchema>;
export type ListVideosQuery = z.infer<typeof listVideosQuery>;
