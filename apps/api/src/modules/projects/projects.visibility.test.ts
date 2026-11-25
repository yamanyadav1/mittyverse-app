import { describe, expect, it } from 'vitest';

import { projectVisibilityFilter } from './projects.service.ts';

describe('projectVisibilityFilter', () => {
  it('owner sees all of their own projects', () => {
    expect(projectVisibilityFilter({ sub: 'u1', role: 'STUDENT' }, 'u1')).toEqual({});
  });

  it('other students only see public projects', () => {
    expect(projectVisibilityFilter({ sub: 'u2', role: 'STUDENT' }, 'u1')).toEqual({
      OR: [{ visibility: { in: ['PUBLIC'] } }, { userId: 'u2' }],
    });
  });

  it('mentors also see "visible to my mentors" projects', () => {
    expect(projectVisibilityFilter({ sub: 'm1', role: 'MENTOR' }, 'u1')).toEqual({
      OR: [{ visibility: { in: ['PUBLIC', 'MENTORS'] } }, { userId: 'm1' }],
    });
  });
});
