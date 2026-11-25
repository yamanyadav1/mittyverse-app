import type { LoginRole } from './auth.schema';

export const ROLE_OPTIONS: { value: LoginRole; label: string; icon: 'person-outline' }[] = [
  { value: 'STUDENT', label: 'Student', icon: 'person-outline' },
  { value: 'MENTOR', label: 'Mentor', icon: 'person-outline' },
];
