import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  EmptyState,
  ErrorView,
  LoadingView,
  SectionHeader,
} from '@/components/ui';
import { useResponsive } from '@/hooks/useResponsive';
import { useAppTheme } from '@/theme';
import type { Lesson } from '@/types/models';
import { formatDate } from '@/utils/format';

import { LessonCard, isToday } from './LessonCard';
import { useLessons } from './lessons.api';

interface LessonFeedProps {
  /** Header panel (progress for students, quick actions for mentors). */
  header: ReactNode;
  showAttendance?: boolean;
  emptyAction?: { label: string; onPress: () => void };
}

/** Compact overview row used in the tablet sidebar ("Modules overview"). */
function OverviewRow({ lesson, showAttendance }: { lesson: Lesson; showAttendance?: boolean }) {
  const { colors, spacing } = useAppTheme();
  const done = lesson.myAttendance === 'PRESENT' || lesson.myAttendance === 'LATE';
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/lessons/[id]', params: { id: lesson.id } })}
      style={({ pressed }) => [styles.overviewRow, { gap: spacing.sm, opacity: pressed ? 0.6 : 1 }]}
    >
      <Ionicons
        name={!showAttendance ? 'book-outline' : done ? 'checkmark' : 'ellipse-outline'}
        size={18}
        color={done ? colors.success : showAttendance ? colors.textMuted : colors.primary}
      />
      <View style={{ flex: 1 }}>
        <AppText variant="label" numberOfLines={1}>
          {lesson.title}
        </AppText>
        <AppText variant="caption" muted>
          {formatDate(lesson.date)}
        </AppText>
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
    </Pressable>
  );
}

/**
 * Today's work on top, earlier classes below. On tablets it becomes a two-pane
 * layout: progress + overview on the left, detailed cards on the right.
 */
export function LessonFeed({ header, showAttendance, emptyAction }: LessonFeedProps) {
  const { spacing } = useAppTheme();
  const { isTablet } = useResponsive();
  const lessons = useLessons();

  if (lessons.isPending) return <LoadingView />;
  if (lessons.isError)
    return <ErrorView error={lessons.error} onRetry={() => void lessons.refetch()} />;

  const all = lessons.data;
  const today = all.filter((l) => isToday(l.date));
  const earlier = all.filter((l) => !isToday(l.date));
  const numberOf = (l: Lesson) => all.length - all.indexOf(l);

  const cards = (
    <View style={{ gap: spacing.md, flex: 1 }}>
      <SectionHeader title="Today's work" />
      {today.length ? (
        today.map((l) => (
          <LessonCard key={l.id} lesson={l} index={numberOf(l)} showAttendance={showAttendance} />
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

      {earlier.length ? (
        <>
          <SectionHeader title="Earlier classes" />
          {earlier.map((l) => (
            <LessonCard key={l.id} lesson={l} index={numberOf(l)} showAttendance={showAttendance} />
          ))}
        </>
      ) : null}

      {lessons.hasNextPage ? (
        <Button
          title="Load older classes"
          variant="ghost"
          loading={lessons.isFetchingNextPage}
          onPress={() => void lessons.fetchNextPage()}
        />
      ) : null}
    </View>
  );

  if (!isTablet) {
    return (
      <View style={{ gap: spacing.lg }}>
        {header}
        {cards}
      </View>
    );
  }

  return (
    <View style={[styles.split, { gap: spacing.xl }]}>
      <View style={[styles.sidebar, { gap: spacing.lg }]}>
        {header}
        <View style={{ gap: spacing.xs }}>
          <SectionHeader title="Classes overview" />
          {all.slice(0, 12).map((l) => (
            <OverviewRow key={l.id} lesson={l} showAttendance={showAttendance} />
          ))}
        </View>
      </View>
      {cards}
    </View>
  );
}

const styles = StyleSheet.create({
  split: { flexDirection: 'row', alignItems: 'flex-start' },
  sidebar: { width: 320 },
  overviewRow: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
});
