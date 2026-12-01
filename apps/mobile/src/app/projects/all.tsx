import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, EmptyState, ErrorView, LoadingView, Screen, ScreenHeader } from '@/components/ui';
import { VISIBILITY_META } from '@/features/projects/projects.api';
import { useProfile } from '@/features/users/users.api';
import { surfaceCard, useAppTheme } from '@/theme';
import { formatDateTime } from '@/utils/format';

const FALLBACK = require('../../../assets/brand/robotics-pro.jpg');

/** Every project on a profile, as large cards. */
export default function AllProjectsScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const { colors, spacing, radius } = useAppTheme();
  const q = useProfile(userId);

  return (
    <Screen scroll style={{ gap: spacing.lg }}>
      <ScreenHeader back title={`Projects${q.data ? ` (${q.data._count.projects})` : ''}`} />
      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : q.data.projects.length ? (
        q.data.projects.map((p) => {
          const vis = VISIBILITY_META[p.visibility];
          return (
            <Pressable
              key={p.id}
              onPress={() => router.push({ pathname: '/projects/[id]', params: { id: p.id } })}
              accessibilityRole="button"
              accessibilityLabel={`Open project ${p.title}`}
              style={[
                styles.card,
                {
                  ...surfaceCard,
                  borderRadius: radius.lg,
                  backgroundColor: colors.surface,
                },
              ]}
            >
              <Image
                source={p.coverUrl ? { uri: p.coverUrl } : FALLBACK}
                style={styles.img}
                contentFit="cover"
              />
              <View style={[styles.pill, { backgroundColor: '#fff' }]}>
                <Ionicons name={vis.icon} size={13} color={colors.text} />
                <AppText variant="caption" style={{ fontWeight: '600' }}>
                  {vis.label}
                </AppText>
              </View>
              <View style={{ padding: 14, gap: 6 }}>
                <AppText variant="heading">{p.title}</AppText>
                <AppText variant="caption" muted>
                  Uploaded {formatDateTime(p.createdAt)}
                </AppText>
                <AppText muted>{p.description}</AppText>
                {p.techStack.length ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {p.techStack.map((t) => (
                      <View key={t} style={[styles.tag, { backgroundColor: colors.primarySoft }]}>
                        <AppText
                          variant="caption"
                          color={colors.primary}
                          style={{ fontWeight: '600' }}
                        >
                          {t}
                        </AppText>
                      </View>
                    ))}
                  </View>
                ) : null}
                <AppText variant="label" color={colors.primary}>
                  View project →
                </AppText>
              </View>
            </Pressable>
          );
        })
      ) : (
        <EmptyState icon="construct-outline" title="No projects yet" />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, overflow: 'hidden' },
  img: { width: '100%', height: 190 },
  pill: {
    position: 'absolute',
    left: 12,
    top: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
});
