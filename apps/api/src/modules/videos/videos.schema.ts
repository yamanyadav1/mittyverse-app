import { z } from 'zod';
import { webUrl } from '../../utils/web-url.ts';

import { paginationQuery } from '../../utils/pagination.ts';

/** Either upload a file (multipart "file") or pass an external URL (YouTube, Drive...). */
export const createVideoSchema = z.object({
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().max(2000).optional(),
  url: webUrl.optional(),
  batchId: z.string().optional(),
  /** Attach the video to a "today's work" lesson. */
  lessonId: z.string().optional(),
  /** One of the lesson's topics, so the session page can group videos by topic. */
  topic: z.string().trim().max(40).optional(),
});

/** Edit a video's details. A link video can also get a new link. */
export const updateVideoSchema = z.object({
  title: z.string().trim().min(2).max(150).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  topic: z.string().trim().max(40).nullable().optional(),
  url: webUrl.optional(),
});

export const listVideosQuery = paginationQuery.extend({ batchId: z.string().optional() });

export type CreateVideoInput = z.infer<typeof createVideoSchema>;
export type UpdateVideoInput = z.infer<typeof updateVideoSchema>;
export type ListVideosQuery = z.infer<typeof listVideosQuery>;
