import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  EmptyState,
  ErrorView,
  LoadingView,
  Screen,
  ScreenHeader,
} from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import { useChildStore } from '@/features/parents/childStore';
import { useProfile } from '@/features/users/users.api';
import { surfaceCard, useAppTheme } from '@/theme';

/** Mentors who taught the student's recent classes. */
export default function MyMentorsScreen() {
  const { colors, spacing, radius } = useAppTheme();
  const userId = useAuthStore((s) => s.user?.id);
  // Parents see the mentors of the child they are viewing.
  const childId = useChildStore((s) => s.childId);
  const q = useProfile(childId ?? userId);
  const mentors = q.data?.mentors ?? [];

  return (
    <Screen scroll style={{ gap: spacing.lg }}>
      <ScreenHeader back title="My Mentors" />
      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : mentors.length ? (
        <View
          style={[
            styles.card,
            { ...surfaceCard, borderRadius: radius.lg, paddingHorizontal: spacing.md },
          ]}
        >
          {mentors.map((m, i) => (
            <Pressable
              key={m.id}
              onPress={() => router.push({ pathname: '/users/[id]', params: { id: m.id } })}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.row,
                { gap: spacing.md, opacity: pressed ? 0.6 : 1 },
                i > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
              ]}
            >
              <Avatar name={m.name} uri={m.avatarUrl} size={52} />
              <View style={{ flex: 1 }}>
                <AppText variant="label" style={{ fontSize: 16 }}>
                  {m.name}
                </AppText>
                <AppText variant="caption" muted numberOfLines={1}>
                  {m.headline ?? 'Mentor · Mittyverse Makerspace'}
                </AppText>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
      ) : (
        <EmptyState
          icon="people-outline"
          title="No mentors yet"
          message="Mentors who teach your classes will appear here."
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 76, paddingVertical: 10 },
});
