import { View } from 'react-native';

import { Button, EmptyState, ErrorView, LoadingView, Screen, ScreenHeader } from '@/components/ui';
import { SessionCard } from '@/features/lessons/SessionCard';
import { useLessons } from '@/features/lessons/lessons.api';
import { useAppTheme } from '@/theme';

/** Every session, newest first, as expandable cards. */
export default function SessionsScreen() {
  const { spacing } = useAppTheme();
  const lessons = useLessons();
  const all = lessons.data ?? [];

  return (
    <Screen
      scroll
      style={{ gap: spacing.md }}
      onRefresh={() => void lessons.refetch()}
      refreshing={lessons.isRefetching}
    >
      <ScreenHeader back title="All Sessions" />
      {lessons.isPending ? (
        <LoadingView />
      ) : lessons.isError ? (
        <ErrorView error={lessons.error} onRetry={() => void lessons.refetch()} />
      ) : all.length ? (
        <View style={{ gap: spacing.md }}>
          {all.map((l, i) => (
            <SessionCard key={l.id} lesson={l} number={all.length - i} />
          ))}
          {lessons.hasNextPage ? (
            <Button
              title="Load older sessions"
              variant="ghost"
              loading={lessons.isFetchingNextPage}
              onPress={() => void lessons.fetchNextPage()}
            />
          ) : null}
        </View>
      ) : (
        <EmptyState
          icon="book-outline"
          title="No sessions yet"
          message="Sessions your mentors post will appear here."
        />
      )}
    </Screen>
  );
}
