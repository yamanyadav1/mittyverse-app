import Ionicons from '@expo/vector-icons/Ionicons';
import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, EmptyState, ErrorView, LoadingView, Screen } from '@/components/ui';
import { useMyFees } from '@/features/fees/fees.api';
import { TaskChecklist } from '@/features/lessons/TaskChecklist';
import { lessonCover } from '@/features/lessons/lessonCover';
import { useLessons } from '@/features/lessons/lessons.api';
import {
  ClassHero,
  Greeting,
  Heading,
  RecentClasses,
  TopBar,
  openLesson,
  pickFeatured,
  useNow,
} from '@/features/home/HomeParts';
import { useResponsive } from '@/hooks/useResponsive';
import { useAppTheme } from '@/theme';
import type { Lesson } from '@/types/models';
import { formatMoney } from '@/utils/format';

function FeesDue() {
  const { colors, spacing, radius } = useAppTheme();
  const fees = useMyFees();
  const due = fees.data?.summary.due ?? 0;
  if (due <= 0) return null;
  return (
    <Pressable
      onPress={() => router.push('/student/profile')}
      accessibilityRole="button"
      style={[
        styles.row,
        {
          gap: spacing.sm,
          padding: spacing.md,
          borderRadius: radius.md,
          backgroundColor: colors.warningSoft,
        },
      ]}
    >
      <Ionicons name="wallet-outline" size={20} color={colors.warning} />
      <AppText variant="label" color={colors.warning} style={{ flex: 1 }}>
        Fee payment due: {formatMoney(due)}
      </AppText>
      <Ionicons name="chevron-forward" size={18} color={colors.warning} />
    </Pressable>
  );
}

function TodaysWork({ lesson }: { lesson: Lesson | null }) {
  const { colors, spacing, radius } = useAppTheme();
  const { width } = useResponsive();
  const sideBySide = width >= 360;
  if (!lesson)
    return (
      <View style={{ gap: spacing.sm }}>
        <Heading title="Today's Work" subtitle="What we did in today's class" />
        <EmptyState
          icon="sunny-outline"
          title="Nothing posted yet"
          message="Your mentor will share today's work after class."
        />
      </View>
    );
  return (
    <View style={{ gap: spacing.md }}>
      <Heading
        title="Today's Work"
        subtitle="What we did in today's class"
        action="View Details"
        onAction={() => openLesson(lesson.id)}
      />
      <View style={{ flexDirection: sideBySide ? 'row' : 'column', gap: spacing.sm }}>
        <Pressable
          onPress={() => openLesson(lesson.id)}
          accessibilityRole="button"
          accessibilityLabel={`Open ${lesson.title}`}
          style={[
            styles.workThumb,
            { borderRadius: radius.lg },
            sideBySide && { flex: 1, height: undefined, minHeight: 150 },
          ]}
        >
          <Image source={lessonCover(lesson)} style={StyleSheet.absoluteFill} contentFit="cover" />
          <View style={styles.scrim} />
          <View style={styles.bigPlay}>
            <Ionicons name="play" size={28} color="#fff" style={{ marginLeft: 3 }} />
          </View>
          <View style={styles.countBadge}>
            <AppText variant="caption" color="#fff" style={{ fontWeight: '700' }}>
              {lesson._count.videos} video{lesson._count.videos === 1 ? '' : 's'}
            </AppText>
          </View>
        </Pressable>
        <View
          style={[
            styles.checkCard,
            {
              borderRadius: radius.lg,
              backgroundColor: colors.surfaceAlt,
              borderColor: colors.border,
              padding: sideBySide ? spacing.sm + 2 : spacing.md,
            },
            sideBySide && { flex: 1.15 },
          ]}
        >
          {lesson.tasks.length ? (
            <TaskChecklist
              lessonId={lesson.id}
              tasks={lesson.tasks}
              mode="student"
              compact={sideBySide}
            />
          ) : (
            <AppText muted>{lesson.summary}</AppText>
          )}
        </View>
      </View>
    </View>
  );
}

export default function StudentHome() {
  const { spacing } = useAppTheme();
  const qc = useQueryClient();
  const lessons = useLessons();
  const now = useNow();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await qc.invalidateQueries();
    setRefreshing(false);
  };

  const all = lessons.data ?? [];
  const featured = pickFeatured(all, now);
  const recent = all.filter((l) => l.id !== featured?.id).slice(0, 8);

  return (
    <Screen scroll onRefresh={onRefresh} refreshing={refreshing} style={{ gap: spacing.lg }}>
      <TopBar profileHref="/student/profile" />
      <Greeting headline={"Let's Build\nSomething Great!"} />
      <FeesDue />
      {lessons.isPending ? (
        <LoadingView />
      ) : lessons.isError ? (
        <ErrorView error={lessons.error} onRetry={() => void lessons.refetch()} />
      ) : (
        <>
          {featured ? <ClassHero lesson={featured} now={now} /> : null}
          <TodaysWork lesson={featured} />
          <RecentClasses lessons={recent} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  dot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  hello: { gap: 4, paddingVertical: 4 },
  helloMark: { position: 'absolute', right: 0, top: 4, width: 120, height: 96, opacity: 0.12 },
  hero: { minHeight: 300, overflow: 'hidden' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.25)',
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 3 },
  openBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 11,
    marginTop: 4,
  },
  workThumb: {
    height: 180,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  bigPlay: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: '#fff',
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  checkCard: { borderWidth: 1, justifyContent: 'center' },
  recent: { width: 210, borderWidth: 1, overflow: 'hidden' },
  recentImg: { width: '100%', height: 116 },
});
