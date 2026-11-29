import { useState } from 'react';
import { Alert, Share } from 'react-native';

import { ErrorView, LoadingView, Screen } from '@/components/ui';
import { ChildSwitcher } from '@/features/parents/ChildSwitcher';
import { useChildStore } from '@/features/parents/childStore';
import { ProfileTopBar } from '@/features/users/ProfileTopBar';
import { ProfileView } from '@/features/users/ProfileView';
import { downloadProfilePdf } from '@/features/users/profilePdf';
import { useProfile } from '@/features/users/users.api';
import { useAppTheme } from '@/theme';

/** Centre tab for parents: the selected child's profile, projects and work. */
export default function ChildProfile() {
  const { spacing } = useAppTheme();
  const childId = useChildStore((s) => s.childId) ?? undefined;
  const q = useProfile(childId);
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
          { label: 'Share Profile', icon: 'share-social-outline', onPress: share },
          { label: 'Download as PDF', icon: 'download-outline', onPress: () => void download() },
        ]}
      />
      <ChildSwitcher />
      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : (
        <ProfileView profile={q.data} isOwn={false} />
      )}
    </Screen>
  );
}
