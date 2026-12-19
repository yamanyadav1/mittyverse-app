import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, EmptyState, LoadingView, Screen, ScreenHeader } from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import { useSwitchChild } from '@/features/parents/parents.api';
import { useActivity, useMarkSeen, useSeenAt } from '@/features/notifications/activity';
import { noticeTitle } from '@/features/pickups/pickups.api';
import { openVideo } from '@/features/videos/VideoCard';
import { PushPreferences } from '@/features/notifications/PushPreferences';
import { surfaceCard, useAppTheme } from '@/theme';

function timeAgo(ms: number) {
  const min = Math.round((Date.now() - ms) / 60000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min}m ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'Yesterday' : `${d} days ago`;
}

/** Recent activity for the signed-in account. */
export default function NotificationsScreen() {
  const seenAt = useSeenAt();
  // Wait for the last-visit time so "new" dots are computed against it.
  if (seenAt.data === undefined) return <LoadingView />;
  return <NotificationsList lastVisit={seenAt.data} />;
}

function NotificationsList({ lastVisit }: { lastVisit: number }) {
  const { colors, spacing, radius } = useAppTheme();
  const { items, isPending } = useActivity();
  const markSeen = useMarkSeen();
  const parent = useAuthStore((s) => s.user?.role === 'PARENT');
  const switchChild = useSwitchChild();
  function openPickup(childId: string) {
    if (parent) {
      switchChild(childId);
      router.push('/pickup-card');
    } else router.push({ pathname: '/verify-pickup', params: { childId } });
  }
  // Keep the previous visit for this screen so new items stay highlighted while open.
  const [baseline] = useState<number | null>(lastVisit);

  useEffect(() => {
    void markSeen();
  }, [markSeen]);

  return (
    <Screen scroll style={{ gap: spacing.lg }}>
      <ScreenHeader back title="Notifications" />
      <PushPreferences />
      {isPending ? (
        <LoadingView />
      ) : items.length ? (
        <View
          style={[
            styles.list,
            { ...surfaceCard, borderRadius: radius.lg, paddingHorizontal: spacing.md },
          ]}
        >
          {items.slice(0, 30).map((item, i) => {
            const isNew = baseline !== null && item.at > baseline;
            const lesson = item.kind === 'lesson' ? item.lesson : null;
            const video = item.kind === 'video' ? item.video : null;
            const pickup = item.kind === 'pickup' ? item.pickup : null;
            return (
              <Pressable
                key={item.id}
                onPress={() =>
                  pickup
                    ? openPickup(pickup.childId)
                    : lesson
                      ? router.push({ pathname: '/lessons/[id]', params: { id: lesson.id } })
                      : openVideo(video!)
                }
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.row,
                  { gap: spacing.md, opacity: pressed ? 0.6 : 1 },
                  i > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                ]}
              >
                <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons
                    name={
                      pickup ? 'id-card-outline' : lesson ? 'book-outline' : 'play-circle-outline'
                    }
                    size={20}
                    color={colors.primary}
                  />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="label" numberOfLines={2}>
                    {pickup
                      ? noticeTitle(pickup)
                      : lesson
                        ? `New session: ${lesson.title}`
                        : `New video: ${video!.title}`}
                  </AppText>
                  <AppText variant="caption" muted>
                    {pickup
                      ? 'Pickup desk'
                      : ((lesson ? lesson.mentor.name : video!.mentor?.name) ?? 'Mentor')}{' '}
                    · {timeAgo(item.at)}
                  </AppText>
                </View>
                {isNew ? (
                  <View style={[styles.newDot, { backgroundColor: colors.primary }]} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ) : (
        <EmptyState
          icon="notifications-outline"
          title="You're all caught up"
          message="New sessions and videos from your mentors will show up here."
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  newDot: { width: 9, height: 9, borderRadius: 5 },
});
