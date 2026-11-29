import { router } from 'expo-router';

import { ErrorView, LoadingView, Screen } from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import { useAppTheme } from '@/theme';

import { ProfileTopBar } from './ProfileTopBar';
import { ProfileView } from './ProfileView';
import { usePortfolioPdf } from './usePortfolioPdf';
import { useProfile } from './users.api';

/** The signed-in user's own profile (centre tab for students and mentors). */
export function MyProfileScreen() {
  const { spacing } = useAppTheme();
  const userId = useAuthStore((s) => s.user?.id);
  const q = useProfile(userId);
  const pdf = usePortfolioPdf(q.data);

  return (
    <Screen
      scroll
      onRefresh={() => void q.refetch()}
      refreshing={q.isRefetching}
      style={{ gap: spacing.md }}
    >
      <ProfileTopBar
        menu={[
          {
            label: 'Edit Profile',
            icon: 'create-outline',
            onPress: () => router.push('/profile/edit'),
          },
          {
            label: pdf.busy === 'share' ? 'Preparing PDF…' : 'Share as PDF',
            icon: 'share-social-outline',
            onPress: pdf.share,
          },
          {
            label: pdf.busy === 'download' ? 'Preparing PDF…' : 'Download as PDF',
            icon: 'download-outline',
            onPress: pdf.download,
          },
        ]}
      />
      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : (
        <ProfileView profile={q.data} isOwn />
      )}
    </Screen>
  );
}
