import { z } from 'zod';
import { webUrl } from '../../utils/web-url.ts';

const optionalUrl = webUrl.max(300).nullable().optional();

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  headline: z.string().trim().max(120).nullable().optional(),
  bio: z.string().trim().max(2000).nullable().optional(),
  location: z.string().trim().max(80).nullable().optional(),
  skills: z.array(z.string().trim().min(1).max(40)).max(30).optional(),
  linkedinUrl: optionalUrl,
  githubUrl: optionalUrl,
  websiteUrl: optionalUrl,
});

export const listStudentsQuery = z.object({
  search: z.string().trim().optional(),
  batchId: z.string().optional(),
});

export const idParam = z.object({ id: z.string().min(1) });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ListStudentsQuery = z.infer<typeof listStudentsQuery>;

export const setBatchSchema = z.object({ batchId: z.string().min(1).nullable() });
export type SetBatchInput = z.infer<typeof setBatchSchema>;
