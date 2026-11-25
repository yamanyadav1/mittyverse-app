import { Redirect } from 'expo-router';

import { useAuthStore } from '@/features/auth';

/** Entry point: send each user straight to their own home (zero extra taps). */
export default function Index() {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Redirect href="/welcome" />;
  return <Redirect href={user.role === 'STUDENT' ? '/student' : '/mentor'} />;
}
