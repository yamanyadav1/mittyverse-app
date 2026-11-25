import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, EmptyState, ErrorView, LoadingView, SectionHeader } from '@/components/ui';
import { useResponsive } from '@/hooks/useResponsive';
import { useAppTheme } from '@/theme';

import { LessonFeatureCard, LessonRow, isToday } from './LessonCard';
import { useLessons } from './lessons.api';

interface LessonFeedProps {
  /** Shown above the feed (greeting for students, dashboard for mentors). */
  header: ReactNode;
  showAttendance?: boolean;
  emptyAction?: { label: string; onPress: () => void };
}

const PREVIEW = 4;

/**
 * Today's work as a big card on top, earlier classes as compact rows below.
 * Tablets put the two side by side.
 */
export function LessonFeed({ header, showAttendance, emptyAction }: LessonFeedProps) {
  const { spacing } = useAppTheme();
  const { isTablet } = useResponsive();
  const lessons = useLessons();
  const [showAll, setShowAll] = useState(false);

  if (lessons.isPending) return <LoadingView />;
  if (lessons.isError)
    return <ErrorView error={lessons.error} onRetry={() => void lessons.refetch()} />;

  const all = lessons.data;
  const today = all.filter((l) => isToday(l.date));
  const earlier = all.filter((l) => !isToday(l.date));
  const visible = showAll ? earlier : earlier.slice(0, PREVIEW);

  const todayBlock = (
    <View style={[{ gap: spacing.md }, isTablet && styles.col]}>
      <SectionHeader title="Today's Work" />
      {today.length ? (
        today.map((l) => (
          <LessonFeatureCard key={l.id} lesson={l} showAttendance={showAttendance} />
        ))
      ) : (
        <EmptyState
          icon="sunny-outline"
          title="Aaj ka kaam abhi nahi aaya"
          message="Mentor class ke baad yahan update karenge."
          actionLabel={emptyAction?.label}
          onAction={emptyAction?.onPress}
        />
      )}
    </View>
  );

  const earlierBlock = earlier.length ? (
    <View style={[{ gap: spacing.xs }, isTablet && styles.col]}>
      <SectionHeader
        title="Previous Classes"
        actionLabel={earlier.length > PREVIEW ? (showAll ? 'Show less' : 'View All') : undefined}
        onAction={() => setShowAll((s) => !s)}
      />
      {visible.map((l) => (
        <LessonRow key={l.id} lesson={l} showAttendance={showAttendance} />
      ))}
      {showAll && lessons.hasNextPage ? (
        <Button
          title="Load older classes"
          variant="ghost"
          loading={lessons.isFetchingNextPage}
          onPress={() => void lessons.fetchNextPage()}
        />
      ) : null}
    </View>
  ) : null;

  return (
    <View style={{ gap: spacing.lg }}>
      {header}
      {isTablet ? (
        <View style={[styles.split, { gap: spacing.xl }]}>
          {todayBlock}
          {earlierBlock}
        </View>
      ) : (
        <>
          {todayBlock}
          {earlierBlock}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  split: { flexDirection: 'row', alignItems: 'flex-start' },
  col: { flex: 1 },
});
