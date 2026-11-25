/** Central query keys so invalidation stays consistent across features. */
export const queryKeys = {
  me: ['me'] as const,
  profile: (id: string) => ['profile', id] as const,
  students: (search = '') => ['students', search] as const,
  lessons: ['lessons'] as const,
  lesson: (id: string) => ['lessons', id] as const,
  myAttendance: (from = '', to = '') => ['attendance', 'me', from, to] as const,
  holidays: (from = '', to = '') => ['holidays', from, to] as const,
  dailyAttendance: (date: string) => ['attendance', 'day', date] as const,
  studentAttendance: (id: string) => ['attendance', 'student', id] as const,
  myFees: ['fees', 'me'] as const,
  studentFees: (id: string) => ['fees', 'student', id] as const,
  gallery: (userId?: string, type?: string) => ['gallery', userId ?? 'all', type ?? 'any'] as const,
  videos: ['videos'] as const,
  videoList: (limit: number) => ['videos', 'list', limit] as const,
};
