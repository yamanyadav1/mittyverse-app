import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { LoadingView } from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import { UpdateBanner } from '@/features/updates/UpdateBanner';
import { AppProviders } from '@/providers/AppProviders';
import { colors } from '@/theme';

export default function RootLayout() {
  const status = useAuthStore((s) => s.status);
  const role = useAuthStore((s) => s.user?.role);
  const bootstrap = useAuthStore((s) => s.bootstrap);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  const isAuthed = status === 'authenticated';
  const isStudent = isAuthed && role === 'STUDENT';
  const isMentor = isAuthed && (role === 'MENTOR' || role === 'ADMIN');

  return (
    <AppProviders>
      <StatusBar style="dark" />
      {status === 'idle' || status === 'loading' ? (
        <LoadingView />
      ) : (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          {/* Route guards: each role only reaches its own area. */}
          <Stack.Protected guard={!isAuthed}>
            <Stack.Screen name="(auth)/welcome" />
            <Stack.Screen name="(auth)/login" />
            <Stack.Screen name="(auth)/register" />
            <Stack.Screen name="(auth)/mentor-register" />
            <Stack.Screen name="(auth)/server" options={{ presentation: 'modal' }} />
          </Stack.Protected>
          <Stack.Protected guard={isStudent}>
            <Stack.Screen name="student" />
          </Stack.Protected>
          <Stack.Protected guard={isMentor}>
            <Stack.Screen name="mentor" />
            <Stack.Screen name="batches" />
            <Stack.Screen name="lessons/new" options={{ presentation: 'modal' }} />
            <Stack.Screen name="videos/new" options={{ presentation: 'modal' }} />
          </Stack.Protected>
          <Stack.Protected guard={isAuthed}>
            <Stack.Screen name="lessons/[id]" />
            <Stack.Screen name="videos/all" />
            <Stack.Screen name="search" />
            <Stack.Screen name="notifications" />
            <Stack.Screen name="sessions" />
            <Stack.Screen name="fees" />
            <Stack.Screen name="mentors" />
            <Stack.Screen name="settings" />
            <Stack.Screen name="projects/all" />
            <Stack.Screen name="profile/section" options={{ presentation: 'modal' }} />
            <Stack.Screen name="videos/[id]" />
            <Stack.Screen name="users/[id]" />
            <Stack.Screen name="profile/edit" options={{ presentation: 'modal' }} />
            <Stack.Screen name="projects/new" options={{ presentation: 'modal' }} />
          </Stack.Protected>
        </Stack>
      )}
      <UpdateBanner />
    </AppProviders>
  );
}
