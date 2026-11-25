import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Share } from 'react-native';

import { ErrorView, LoadingView, Screen } from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import { useAppTheme } from '@/theme';

import { ProfileTopBar } from './ProfileTopBar';
import { ProfileView } from './ProfileView';
import { downloadProfilePdf } from './profilePdf';
import { useProfile } from './users.api';

/** The signed-in user's own profile (centre tab for students and mentors). */
export function MyProfileScreen() {
  const { spacing } = useAppTheme();
  const userId = useAuthStore((s) => s.user?.id);
  const q = useProfile(userId);
  const [busy, setBusy] = useState(false);

  const share = () => {
    if (!q.data) return;
    const { name, headline } = q.data;
    void Share.share({
      message: `${name}${headline ? ` – ${headline}` : ''} · Mittyverse Makerspace`,
    });
  };

  const download = async () => {
    if (!q.data || busy) return;
    setBusy(true);
    try {
      await downloadProfilePdf(q.data);
    } catch (e) {
      Alert.alert('Download failed', e instanceof Error ? e.message : 'Please try again');
    } finally {
      setBusy(false);
    }
  };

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
          { label: 'Share Profile', icon: 'share-social-outline', onPress: share },
          { label: 'Download as PDF', icon: 'download-outline', onPress: () => void download() },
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
