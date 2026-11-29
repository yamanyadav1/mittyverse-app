import type { LoginRole } from './auth.schema';

export const ROLE_OPTIONS: {
  value: LoginRole;
  label: string;
  icon: 'person-outline' | 'school-outline' | 'people-outline';
}[] = [
  { value: 'STUDENT', label: 'Student', icon: 'person-outline' },
  { value: 'MENTOR', label: 'Mentor', icon: 'school-outline' },
  { value: 'PARENT', label: 'Parent', icon: 'people-outline' },
];
