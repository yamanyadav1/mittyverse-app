import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';

import { LoadingView } from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import { PushRegistration } from '@/features/notifications/PushRegistration';
import { ParentGate } from '@/features/parents/ParentGate';
import { UpdateBanner } from '@/features/updates/UpdateBanner';
import { AppProviders } from '@/providers/AppProviders';
import { colors } from '@/theme';
import { FONT_FILES } from '@/theme/fonts';

export default function RootLayout() {
  const status = useAuthStore((s) => s.status);
  const role = useAuthStore((s) => s.user?.role);
  const bootstrap = useAuthStore((s) => s.bootstrap);
  // Brand fonts; if they fail to load the app still opens with system fonts.
  const [fontsLoaded, fontError] = useFonts(FONT_FILES);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  const isAuthed = status === 'authenticated';
  const isStudent = isAuthed && role === 'STUDENT';
  const isMentor = isAuthed && (role === 'MENTOR' || role === 'ADMIN');
  const isParent = isAuthed && role === 'PARENT';
  const isAdmin = isAuthed && role === 'ADMIN';

  return (
    <AppProviders>
      <StatusBar style="dark" />
      {status === 'idle' || status === 'loading' || (!fontsLoaded && !fontError) ? (
        <LoadingView />
      ) : (
        <MaybeParentGate parent={isParent}>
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
              <Stack.Screen name="(auth)/parent-register" />
              <Stack.Screen name="(auth)/server" options={{ presentation: 'modal' }} />
            </Stack.Protected>
            <Stack.Protected guard={isStudent}>
              <Stack.Screen name="learn/[id]" />
              <Stack.Screen name="student" />
              <Stack.Screen name="parent-code" />
            </Stack.Protected>
            <Stack.Protected guard={isMentor}>
              <Stack.Screen name="mentor" />
              <Stack.Screen name="verify-pickup" />
              <Stack.Screen name="signup-time-slots" />
              <Stack.Screen name="batches" />
              <Stack.Screen name="batch/[id]" />
              <Stack.Screen name="tasks/new" options={{ presentation: 'modal' }} />
              <Stack.Screen name="fees/overview" />
              <Stack.Screen name="fees/[studentId]" />
              <Stack.Screen name="fees/form" options={{ presentation: 'modal' }} />
              <Stack.Screen name="lessons/new" options={{ presentation: 'modal' }} />
              <Stack.Screen name="videos/new" options={{ presentation: 'modal' }} />
              <Stack.Screen name="videos/edit" options={{ presentation: 'modal' }} />
            </Stack.Protected>
            <Stack.Protected guard={isAdmin}>
              <Stack.Screen name="admin" />
              <Stack.Screen name="people/[id]" />
              <Stack.Screen name="invite-code" />
            </Stack.Protected>
            <Stack.Protected guard={isParent}>
              <Stack.Screen name="parent" />
              <Stack.Screen name="pickup-card" />
              <Stack.Screen name="children" />
              <Stack.Screen name="add-child" options={{ presentation: 'modal' }} />
            </Stack.Protected>
            <Stack.Protected guard={isAuthed}>
              <Stack.Screen name="lessons/[id]" />
              <Stack.Screen name="tasks/all" />
              <Stack.Screen name="tasks/[id]" />
              <Stack.Screen name="videos/all" />
              <Stack.Screen name="search" />
              <Stack.Screen name="notifications" />
              <Stack.Screen name="sessions" />
              <Stack.Screen name="mentors" />
              <Stack.Screen name="settings" />
              <Stack.Screen name="projects/all" />
              <Stack.Screen name="profile/section" options={{ presentation: 'modal' }} />
              <Stack.Screen name="videos/[id]" />
              <Stack.Screen name="users/[id]" />
              <Stack.Screen name="profile/edit" options={{ presentation: 'modal' }} />
              <Stack.Screen name="projects/new" options={{ presentation: 'modal' }} />
              <Stack.Screen name="projects/edit" options={{ presentation: 'modal' }} />
              <Stack.Screen name="projects/[id]" />
            </Stack.Protected>
          </Stack>
        </MaybeParentGate>
      )}
      <UpdateBanner />
      <PushRegistration />
    </AppProviders>
  );
}

/** Parents always have a child selected before any screen renders. */
function MaybeParentGate({ parent, children }: { parent: boolean; children: ReactNode }) {
  return parent ? <ParentGate>{children}</ParentGate> : children;
}
