import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Avatar, Logo } from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import { isToday } from '@/features/lessons/LessonCard';
import { classState, formatDuration, startClock } from '@/features/lessons/classTime';
import { lessonCover } from '@/features/lessons/lessonCover';
import { useHasNewActivity } from '@/features/notifications/activity';
import { useResponsive } from '@/hooks/useResponsive';
import { fonts, useAppTheme } from '@/theme';
import type { Lesson } from '@/types/models';
import { firstName, formatDate, greeting } from '@/utils/format';

const MARK = require('../../../assets/brand/mark.png');

export const openLesson = (id: string) =>
  router.push({ pathname: '/lessons/[id]', params: { id } });

/** Re-render every minute so "Live Now" timings stay current. */
export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/** The class to feature: live now, else next today, else the latest one today. */
export function pickFeatured(lessons: Lesson[], now: Date) {
  const today = lessons.filter((l) => isToday(l.date));
  return (
    today.find((l) => classState(l, now).kind === 'live') ??
    today.find((l) => classState(l, now).kind === 'upcoming') ??
    today[0] ??
    null
  );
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

/** Logo on the left; search, notifications and profile photo on the right. */
export function TopBar({ profileHref }: { profileHref: Href }) {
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
        onPress={() => router.push(profileHref)}
        accessibilityRole="button"
        accessibilityLabel="My profile"
        style={{ marginLeft: 6 }}
      >
        <Avatar name={user?.name} uri={user?.avatarUrl} size={44} />
      </Pressable>
    </View>
  );
}

/** "Good evening, Name 👋" with a big serif headline. */
export function Greeting({ headline }: { headline: string }) {
  const { colors } = useAppTheme();
  const { isTablet } = useResponsive();
  const user = useAuthStore((s) => s.user);
  // Re-renders every minute, so the greeting changes while the app stays open.
  const now = useNow();
  return (
    <View style={styles.hello}>
      <Image source={MARK} style={styles.helloMark} contentFit="contain" />
      <AppText muted style={{ fontSize: 16 }}>
        {greeting(now)}, {firstName(user?.name)} 👋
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
        {headline}
      </AppText>
    </View>
  );
}

/** Serif section title with a subtitle and an optional "View All →". */
export function Heading({
  title,
  subtitle,
  action,
  onAction,
}: {
  title: string;
  subtitle?: string;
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
        {subtitle ? <AppText muted>{subtitle}</AppText> : null}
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

interface HeroAction {
  label: string;
  icon: 'arrow-forward' | 'checkbox-outline' | 'add';
  onPress: () => void;
}

/** Dark photo card for the featured class: status pill, mentor, live progress, actions. */
export function ClassHero({
  lesson,
  now,
  actions,
  extra,
}: {
  lesson: Lesson;
  now: Date;
  /** Buttons at the bottom right; defaults to "Open Class". */
  actions?: HeroAction[];
  /** Extra line under the mentor (e.g. "12/15 students present"). */
  extra?: ReactNode;
}) {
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
        : state.kind === 'ended'
          ? { label: 'Completed', color: colors.success, icon: 'checkmark-circle' as const }
          : { label: "Today's Class", color: colors.primary, icon: 'today-outline' as const };
  const buttons = actions ?? [
    { label: 'Open Class', icon: 'arrow-forward' as const, onPress: () => openLesson(lesson.id) },
  ];

  return (
    // A plain container: the buttons inside are the tap targets (no nested buttons).
    <View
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
            maxWidth: '82%',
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
        {extra}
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
        <View
          style={[styles.row, { gap: spacing.sm, justifyContent: 'flex-end', flexWrap: 'wrap' }]}
        >
          {buttons.map((b, i) => (
            <Pressable
              key={b.label}
              onPress={b.onPress}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.heroBtn,
                i === buttons.length - 1
                  ? { backgroundColor: '#fff' }
                  : { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.85)' },
                pressed && { opacity: 0.8 },
              ]}
            >
              <AppText
                variant="label"
                color={i === buttons.length - 1 ? colors.primary : '#fff'}
                style={{ fontSize: 15 }}
              >
                {b.label}
              </AppText>
              <Ionicons
                name={b.icon}
                size={18}
                color={i === buttons.length - 1 ? colors.primary : '#fff'}
              />
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

/** Past sessions as a vertical list: photo, title, date and video count. */
export function RecentClasses({
  lessons,
  title = 'Recent Classes',
  subtitle = 'Continue learning from your past sessions',
  hasMore,
  loadingMore,
  onLoadMore,
}: {
  lessons: Lesson[];
  title?: string;
  subtitle?: string;
  /** Older sessions exist on the server: show a "Show older classes" button. */
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
}) {
  const { colors, spacing, radius } = useAppTheme();
  if (!lessons.length) return null;
  return (
    <View style={{ gap: spacing.md }}>
      <Heading title={title} subtitle={subtitle} />
      <View style={{ gap: spacing.sm }}>
        {lessons.map((l) => {
          const videos = l._count?.videos ?? 0;
          return (
            <Pressable
              key={l.id}
              onPress={() => openLesson(l.id)}
              accessibilityRole="button"
              accessibilityLabel={`${l.title}, ${formatDate(l.date)}`}
              style={({ pressed }) => [
                styles.recent,
                {
                  borderRadius: radius.lg,
                  borderColor: colors.border,
                  backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
                  gap: spacing.md,
                },
              ]}
            >
              <Image
                source={lessonCover(l)}
                style={[styles.recentImg, { borderRadius: radius.md }]}
                contentFit="cover"
              />
              <View style={{ flex: 1, gap: 4 }}>
                <AppText variant="label" numberOfLines={2}>
                  {l.title}
                </AppText>
                <View style={[styles.row, { gap: 6 }]}>
                  <Ionicons name="calendar-outline" size={14} color={colors.textMuted} />
                  <AppText variant="caption" muted>
                    {formatDate(l.date)}
                  </AppText>
                </View>
                <View style={[styles.row, { gap: 6 }]}>
                  <Ionicons name="play-circle-outline" size={14} color={colors.primary} />
                  <AppText variant="caption" color={colors.primary}>
                    {videos ? `${videos} video${videos === 1 ? '' : 's'}` : 'Class notes'}
                  </AppText>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          );
        })}
      </View>
      {hasMore && onLoadMore ? (
        <Pressable
          onPress={onLoadMore}
          disabled={loadingMore}
          accessibilityRole="button"
          style={[styles.more, { borderColor: colors.border, borderRadius: radius.md }]}
        >
          <AppText variant="label" color={colors.primary}>
            {loadingMore ? 'Loading…' : 'Show older classes'}
          </AppText>
        </Pressable>
      ) : null}
    </View>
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
  heroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
    marginTop: 4,
  },
  recent: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, padding: 10 },
  recentImg: { width: 96, height: 72 },
  more: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, minHeight: 46 },
});
