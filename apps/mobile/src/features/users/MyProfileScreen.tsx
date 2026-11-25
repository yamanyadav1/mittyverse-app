import { ErrorView, LoadingView, Screen, Button } from '@/components/ui';
import { useAuthStore, useSignOut } from '@/features/auth';
import { useAppTheme } from '@/theme';

import { ProfileView } from './ProfileView';
import { useProfile } from './users.api';

/** Shared by the student and mentor "Profile" tabs. */
export function MyProfileScreen() {
  const { spacing } = useAppTheme();
  const userId = useAuthStore((s) => s.user?.id);
  const signOut = useSignOut();
  const q = useProfile(userId);

  return (
    <Screen scroll onRefresh={() => void q.refetch()} refreshing={q.isRefetching}>
      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : (
        <ProfileView profile={q.data} isOwn />
      )}
      <Button
        title="Logout"
        icon="log-out-outline"
        variant="danger"
        onPress={() => void signOut()}
        style={{ marginTop: spacing.xl }}
      />
    </Screen>
  );
}
