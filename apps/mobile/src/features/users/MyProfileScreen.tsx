import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, Share, View } from 'react-native';

import { Button, ErrorView, LoadingView, Screen, ScreenHeader } from '@/components/ui';
import { useAuthStore, useSignOut } from '@/features/auth';
import { useAppTheme } from '@/theme';

import { ProfileView } from './ProfileView';
import { useProfile } from './users.api';

/** Shared by the student and mentor "Profile" tabs. */
export function MyProfileScreen() {
  const { colors, spacing } = useAppTheme();
  const userId = useAuthStore((s) => s.user?.id);
  const signOut = useSignOut();
  const q = useProfile(userId);

  const share = () => {
    if (!q.data) return;
    const { name, headline } = q.data;
    void Share.share({
      message: `${name}${headline ? ` – ${headline}` : ''} · Mittyverse Makerspace`,
    });
  };

  const actions = (
    <View style={{ flexDirection: 'row', gap: spacing.xs }}>
      <Pressable
        onPress={share}
        accessibilityRole="button"
        accessibilityLabel="Share profile"
        hitSlop={8}
        style={{ padding: 8 }}
      >
        <Ionicons name="share-social-outline" size={22} color={colors.text} />
      </Pressable>
      <Pressable
        onPress={() => router.push('/profile/edit')}
        accessibilityRole="button"
        accessibilityLabel="Edit profile"
        hitSlop={8}
        style={{ padding: 8 }}
      >
        <Ionicons name="settings-outline" size={22} color={colors.text} />
      </Pressable>
    </View>
  );

  return (
    <Screen
      scroll
      onRefresh={() => void q.refetch()}
      refreshing={q.isRefetching}
      style={{ gap: spacing.md }}
    >
      <ScreenHeader title="Profile" right={actions} />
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
        variant="ghost"
        onPress={() => void signOut()}
        style={{ marginTop: spacing.sm }}
      />
    </Screen>
  );
}
