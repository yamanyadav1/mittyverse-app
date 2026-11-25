import Ionicons from '@expo/vector-icons/Ionicons';
import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Avatar, EmptyState, ErrorView, LoadingView, Logo, Screen } from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import { useMyFees } from '@/features/fees/fees.api';
import { isToday } from '@/features/lessons/LessonCard';
import { TaskChecklist } from '@/features/lessons/TaskChecklist';
import { classState, formatDuration, startClock } from '@/features/lessons/classTime';
import { lessonCover } from '@/features/lessons/lessonCover';
import { useLessons } from '@/features/lessons/lessons.api';
import { useHasNewActivity } from '@/features/notifications/activity';
import { useResponsive } from '@/hooks/useResponsive';
import { fonts, useAppTheme } from '@/theme';
import type { Lesson } from '@/types/models';
import { firstName, formatDate, formatMoney, greeting } from '@/utils/format';

const MARK = require('../../../assets/brand/mark.png');

const openLesson = (id: string) => router.push({ pathname: '/lessons/[id]', params: { id } });

/** Re-render every minute so "Live Now" timings stay current. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function IconButton({
  icon,
  label,
  onPress,
  dot,
}: {
  icon: 'search-outline' | 'notifications-outline';
  label: string;
  onPress: () => void;
  dot?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.6 : 1 }]}
    >
      <Ionicons name={icon} size={25} color={colors.text} />
      {dot ? <View style={[styles.dot, { backgroundColor: colors.primary }]} /> : null}
    </Pressable>
  );
}

function TopBar() {
  const user = useAuthStore((s) => s.user);
  const hasNew = useHasNewActivity();
  return (
    <View style={[styles.row, { gap: 4 }]}>
      <View style={{ flex: 1, alignItems: 'flex-start' }}>
        <Logo width={140} />
      </View>
      <IconButton icon="search-outline" label="Search" onPress={() => router.push('/search')} />
      <IconButton
        icon="notifications-outline"
        label="Notifications"
        dot={hasNew}
        onPress={() => router.push('/notifications')}
      />
      <Pressable
        onPress={() => router.push('/student/profile')}
        accessibilityRole="button"
        accessibilityLabel="My profile"
        style={{ marginLeft: 6 }}
      >
        <Avatar name={user?.name} uri={user?.avatarUrl} size={44} />
      </Pressable>
    </View>
  );
}

function Hello() {
  const { colors } = useAppTheme();
  const { isTablet } = useResponsive();
  const user = useAuthStore((s) => s.user);
  return (
    <View style={styles.hello}>
      <Image source={MARK} style={styles.helloMark} contentFit="contain" />
      <AppText muted style={{ fontSize: 16 }}>
        {greeting()}, {firstName(user?.name)} 👋
      </AppText>
      <AppText
        style={{
          fontFamily: fonts.display,
          fontWeight: '700',
          fontSize: isTablet ? 44 : 32,
          lineHeight: isTablet ? 50 : 37,
          color: colors.text,
        }}
      >
        {"Let's Build\nSomething Great!"}
      </AppText>
    </View>
  );
}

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

/** The class to feature: live now, else next today, else the latest one today. */
function pickFeatured(lessons: Lesson[], now: Date) {
  const today = lessons.filter((l) => isToday(l.date));
  return (
    today.find((l) => classState(l, now).kind === 'live') ??
    today.find((l) => classState(l, now).kind === 'upcoming') ??
    today[0] ??
    null
  );
}

function ClassHero({ lesson, now }: { lesson: Lesson; now: Date }) {
  const { colors, spacing, radius } = useAppTheme();
  const state = classState(lesson, now);
  const pill =
    state.kind === 'live'
      ? { label: 'Live Now', color: colors.danger, icon: 'radio-outline' as const }
      : state.kind === 'upcoming'
        ? {
            label: `Starts at ${startClock(lesson)}`,
            color: colors.primary,
            icon: 'time-outline' as const,
          }
        : { label: "Today's Class", color: colors.primary, icon: 'today-outline' as const };

  return (
    <Pressable
      onPress={() => openLesson(lesson.id)}
      accessibilityRole="button"
      accessibilityLabel={`${pill.label}: ${lesson.title}`}
      style={[styles.hero, { borderRadius: radius.lg + 4 }]}
    >
      <Image source={lessonCover(lesson)} style={StyleSheet.absoluteFill} contentFit="cover" />
      <LinearGradient
        colors={['rgba(20,8,40,0.96)', 'rgba(20,8,40,0.75)', 'rgba(20,8,40,0.15)']}
        locations={[0, 0.5, 1]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={{ padding: spacing.md + 4, gap: 10, flex: 1 }}>
        <View style={[styles.pill, { backgroundColor: '#fff' }]}>
          <Ionicons name={pill.icon} size={14} color={pill.color} />
          <AppText variant="caption" color={pill.color} style={{ fontWeight: '800' }}>
            {pill.label}
          </AppText>
        </View>
        <AppText variant="overline" color="rgba(255,255,255,0.8)">
          {state.kind === 'live' ? 'Current class' : 'Class'}
        </AppText>
        <AppText
          color="#fff"
          numberOfLines={2}
          style={{
            fontFamily: fonts.display,
            fontWeight: '700',
            fontSize: 26,
            lineHeight: 30,
            maxWidth: '78%',
          }}
        >
          {lesson.title}
        </AppText>
        <View style={[styles.row, { gap: 10 }]}>
          <Avatar name={lesson.mentor.name} uri={lesson.mentor.avatarUrl} size={36} />
          <View>
            <AppText variant="caption" color="rgba(255,255,255,0.75)">
              Mentor
            </AppText>
            <AppText variant="label" color="#fff">
              {lesson.mentor.name}
            </AppText>
          </View>
        </View>
        <View style={{ flex: 1 }} />
        {state.kind === 'live' ? (
          <View style={{ gap: 6 }}>
            <View style={[styles.row, { gap: 6 }]}>
              <Ionicons name="time-outline" size={14} color="rgba(255,255,255,0.85)" />
              <AppText variant="caption" color="rgba(255,255,255,0.85)">
                {formatDuration(state.elapsedMin)} elapsed · {formatDuration(state.remainingMin)}{' '}
                remaining
              </AppText>
            </View>
            <View style={[styles.row, { gap: 10 }]}>
              <View style={[styles.track, { flex: 1 }]}>
                <View
                  style={[
                    styles.fill,
                    { width: `${state.progress * 100}%`, backgroundColor: '#8B5CF6' },
                  ]}
                />
              </View>
              <AppText variant="caption" color="#fff">
                {Math.round(state.progress * 100)}%
              </AppText>
            </View>
          </View>
        ) : null}
        <View style={styles.openBtn}>
          <AppText variant="label" color={colors.primary} style={{ fontSize: 15 }}>
            Open Class
          </AppText>
          <Ionicons name="arrow-forward" size={18} color={colors.primary} />
        </View>
      </View>
    </Pressable>
  );
}

function Heading({
  title,
  subtitle,
  action,
  onAction,
}: {
  title: string;
  subtitle: string;
  action?: string;
  onAction?: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.row, { alignItems: 'flex-end', gap: 8 }]}>
      <View style={{ flex: 1 }}>
        <AppText
          style={{ fontFamily: fonts.display, fontWeight: '700', fontSize: 24, lineHeight: 29 }}
        >
          {title}
        </AppText>
        <AppText muted>{subtitle}</AppText>
      </View>
      {action && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          hitSlop={8}
          style={[styles.row, { gap: 4, paddingBottom: 2 }]}
        >
          <AppText variant="label" color={colors.primary}>
            {action}
          </AppText>
          <Ionicons name="arrow-forward" size={16} color={colors.primary} />
        </Pressable>
      ) : null}
    </View>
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

function RecentClasses({ lessons }: { lessons: Lesson[] }) {
  const { colors, spacing, radius } = useAppTheme();
  if (!lessons.length) return null;
  return (
    <View style={{ gap: spacing.md }}>
      <Heading
        title="Recent Classes"
        subtitle="Continue learning from your past sessions"
        action="View All"
        onAction={() => router.push('/sessions')}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.md, paddingRight: spacing.md, paddingBottom: 6 }}
        style={{ marginRight: -spacing.md }}
      >
        {lessons.map((l) => (
          <Pressable
            key={l.id}
            onPress={() => openLesson(l.id)}
            accessibilityRole="button"
            accessibilityLabel={l.title}
            style={({ pressed }) => [
              styles.recent,
              {
                borderRadius: radius.lg,
                borderColor: colors.border,
                backgroundColor: colors.surface,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Image source={lessonCover(l)} style={styles.recentImg} contentFit="cover" />
            <View style={{ padding: 12, gap: 6 }}>
              <AppText variant="label" numberOfLines={2} style={{ minHeight: 40 }}>
                {l.title}
              </AppText>
              <View style={[styles.row, { gap: 6 }]}>
                <Ionicons name="play-circle-outline" size={16} color={colors.primary} />
                <AppText variant="caption" muted>
                  {formatDate(l.date)}
                </AppText>
              </View>
            </View>
          </Pressable>
        ))}
      </ScrollView>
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
      <TopBar />
      <Hello />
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
