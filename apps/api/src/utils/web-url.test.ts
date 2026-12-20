import { expect, it } from 'vitest';
import { createProjectSchema } from '../modules/projects/projects.schema.ts';
import { updateProfileSchema } from '../modules/users/users.schema.ts';
import { achievementSchema } from '../modules/users/profileSections.ts';
import { createVideoSchema } from '../modules/videos/videos.schema.ts';
import { webUrl } from './web-url.ts';

it.each([
  'javascript:alert(1)',
  'file:///private/file',
  'intent://launch',
  'data:text/html,test',
  'https://user:secret@example.test',
  'not a URL',
])('rejects unsafe user web link %s across project/profile/video inputs', (url) => {
  expect(webUrl.safeParse(url).success).toBe(false);
  expect(
    createProjectSchema.safeParse({ title: 'Test', description: 'Test description', demoUrl: url })
      .success,
  ).toBe(false);
  expect(updateProfileSchema.safeParse({ websiteUrl: url }).success).toBe(false);
  expect(achievementSchema.safeParse({ title: 'Award', url }).success).toBe(false);
  expect(createVideoSchema.safeParse({ title: 'Video', url }).success).toBe(false);
});

it.each(['https://example.test/path?a=1', 'http://example.test/video.mp4'])(
  'preserves ordinary web links %s',
  (url) => expect(webUrl.safeParse(url).success).toBe(true),
);
