import { z } from 'zod';
import { webUrl } from '../../utils/web-url.ts';

const url = webUrl.max(300).nullable().optional();

export const createProjectSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(5000),
  techStack: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  coverUrl: url,
  repoUrl: url,
  demoUrl: url,
  visibility: z.enum(['PUBLIC', 'MENTORS', 'PRIVATE']).default('PUBLIC'),
});

// No defaults on update, otherwise omitted fields would be reset.
export const updateProjectSchema = createProjectSchema
  .extend({ techStack: z.array(z.string().trim().min(1).max(40)).max(20).optional() })
  .partial()
  .extend({ visibility: z.enum(['PUBLIC', 'MENTORS', 'PRIVATE']).optional() });

export const listProjectsQuery = z.object({ userId: z.string().optional() });

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
