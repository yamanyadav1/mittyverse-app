import { Redirect } from 'expo-router';

import { useAuthStore } from '@/features/auth';

/** Entry point: send each user straight to their own home (zero extra taps). */
export default function Index() {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Redirect href="/welcome" />;
  if (user.role === 'STUDENT') return <Redirect href="/student" />;
  if (user.role === 'PARENT') return <Redirect href="/parent" />;
  if (user.role === 'ADMIN') return <Redirect href="/admin" />;
  return <Redirect href="/mentor" />;
}
