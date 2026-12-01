import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Avatar, Logo } from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import { isToday } from '@/features/lessons/LessonCard';
import { classState, formatDuration, startClock, timeRange } from '@/features/lessons/classTime';
import { lessonCover } from '@/features/lessons/lessonCover';
import { useHasNewActivity } from '@/features/notifications/activity';
import { useResponsive } from '@/hooks/useResponsive';
import { fonts, useAppTheme } from '@/theme';
import type { Lesson } from '@/types/models';
import { firstName, formatDate, greeting } from '@/utils/format';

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
      <Ionicons name={icon} size={24} color={colors.textMuted} />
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
        <Logo width={124} />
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
        <Avatar name={user?.name} uri={user?.avatarUrl} size={36} />
      </Pressable>
    </View>
  );
}

const MARK = require('../../../assets/brand/mark.png');

/**
 * Sticky app bar for tab screens (Stitch design): logo mark and the page name on the
 * left; search, notifications and profile photo on the right.
 */
const PROFILE_BY_ROLE: Record<string, Href> = {
  STUDENT: '/student/profile',
  PARENT: '/parent/child',
  MENTOR: '/mentor/profile',
  ADMIN: '/admin/more',
};

export function AppBar({ title, profileHref }: { title: string; profileHref?: Href }) {
  const { colors, spacing, shadow } = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const profile = profileHref ?? PROFILE_BY_ROLE[user?.role ?? 'STUDENT'] ?? '/';
  const hasNew = useHasNewActivity();
  return (
    <View
      style={[
        styles.appBar,
        { backgroundColor: colors.surface, paddingHorizontal: spacing.md },
        shadow.card,
      ]}
    >
      <Image source={MARK} style={styles.appBarMark} contentFit="contain" />
      <AppText variant="heading" numberOfLines={1} style={{ flex: 1 }}>
        {title}
      </AppText>
      <IconButton icon="search-outline" label="Search" onPress={() => router.push('/search')} />
      <IconButton
        icon="notifications-outline"
        label="Notifications"
        dot={hasNew}
        onPress={() => router.push('/notifications')}
      />
      <Pressable
        onPress={() => router.push(profile)}
        accessibilityRole="button"
        accessibilityLabel="My profile"
        style={{ marginLeft: 4 }}
      >
        <Avatar name={user?.name} uri={user?.avatarUrl} size={34} />
      </Pressable>
    </View>
  );
}

/** "Good evening, Name 👋" with a big serif headline. */
export function Greeting({ headline, tone }: { headline: string; tone?: 'primary' }) {
  const { colors } = useAppTheme();
  const { isTablet } = useResponsive();
  const user = useAuthStore((s) => s.user);
  // Re-renders every minute, so the greeting changes while the app stays open.
  const now = useNow();
  return (
    <View style={styles.hello}>
      <AppText variant="label" muted>
        {greeting(now)}, {firstName(user?.name)} 👋
      </AppText>
      <AppText
        style={{
          fontFamily: fonts.display,
          fontSize: isTablet ? 40 : 28,
          lineHeight: isTablet ? 48 : 36,
          letterSpacing: -0.4,
          color: tone === 'primary' ? '#3B1179' : colors.text,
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
        <AppText variant="heading">{title}</AppText>
        {subtitle ? (
          <AppText variant="caption" muted>
            {subtitle}
          </AppText>
        ) : null}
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

/** Featured class card: photo on top with the status pill, then title, mentor, time, progress, actions. */
export function ClassHero({
  lesson,
  now,
  actions,
  extra,
}: {
  lesson: Lesson;
  now: Date;
  /** Buttons at the bottom; the last one is the main (filled) button. Defaults to "Open Class". */
  actions?: HeroAction[];
  /** Extra line under the mentor (e.g. "12/15 students present"). */
  extra?: ReactNode;
}) {
  const { colors, spacing, radius, shadow } = useAppTheme();
  const state = classState(lesson, now);
  const range = timeRange(lesson);
  const pill =
    state.kind === 'live'
      ? { label: 'Live Now', bg: colors.danger, dot: true }
      : state.kind === 'upcoming'
        ? { label: `Starts at ${startClock(lesson)}`, bg: colors.primary, dot: false }
        : state.kind === 'ended'
          ? { label: 'Completed', bg: colors.success, dot: false }
          : { label: "Today's Class", bg: colors.primary, dot: false };
  const buttons = actions ?? [
    { label: 'Open Class', icon: 'arrow-forward' as const, onPress: () => openLesson(lesson.id) },
  ];

  return (
    // A plain container: the buttons inside are the tap targets (no nested buttons).
    <View
      accessibilityLabel={`${pill.label}: ${lesson.title}`}
      style={[
        styles.hero,
        { borderRadius: radius.lg, backgroundColor: colors.surface },
        shadow.raised,
      ]}
    >
      <View style={styles.heroPhoto}>
        <Image source={lessonCover(lesson)} style={StyleSheet.absoluteFill} contentFit="cover" />
        <LinearGradient
          colors={['rgba(26,28,28,0)', 'rgba(26,28,28,0.4)']}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.pill, { backgroundColor: pill.bg }]}>
          {pill.dot ? <View style={styles.liveDot} /> : null}
          <AppText variant="caption" color="#fff" style={{ fontWeight: '700' }}>
            {pill.label}
          </AppText>
        </View>
      </View>

      <View style={{ padding: spacing.md, gap: spacing.md }}>
        <View style={{ gap: 6 }}>
          <AppText variant="overline" color={colors.primary}>
            {state.kind === 'live' ? 'Current class' : 'Class'}
          </AppText>
          <AppText variant="heading" numberOfLines={2}>
            {lesson.title}
          </AppText>
          <View style={[styles.row, { gap: spacing.sm, justifyContent: 'space-between' }]}>
            <View style={[styles.row, { gap: spacing.sm, flexShrink: 1 }]}>
              <Avatar name={lesson.mentor.name} uri={lesson.mentor.avatarUrl} size={28} />
              <AppText variant="caption" muted numberOfLines={1} style={{ flexShrink: 1 }}>
                {lesson.mentor.name}
              </AppText>
            </View>
            {range ? (
              <View style={[styles.row, { gap: 4 }]}>
                <Ionicons name="time-outline" size={15} color={colors.textMuted} />
                <AppText variant="caption" muted>
                  {range}
                </AppText>
              </View>
            ) : null}
          </View>
          {extra}
        </View>

        {state.kind === 'live' ? (
          <View
            style={[
              styles.progressBox,
              { backgroundColor: colors.surfaceAlt, borderRadius: radius.md },
            ]}
          >
            <View style={[styles.row, { justifyContent: 'space-between', gap: 8 }]}>
              <AppText variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>
                In Progress
              </AppText>
              <AppText variant="caption" muted numberOfLines={1} style={{ flexShrink: 1 }}>
                {formatDuration(state.elapsedMin)} elapsed · {formatDuration(state.remainingMin)}{' '}
                left
              </AppText>
            </View>
            <View style={[styles.track, { backgroundColor: '#E2E2E2' }]}>
              <View
                style={[
                  styles.fill,
                  { width: `${state.progress * 100}%`, backgroundColor: colors.primary },
                ]}
              />
            </View>
          </View>
        ) : null}

        <View style={{ gap: spacing.sm }}>
          {buttons.map((b, i) => {
            const main = i === buttons.length - 1;
            return (
              <Pressable
                key={b.label}
                onPress={b.onPress}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.heroBtn,
                  { borderRadius: radius.md },
                  main
                    ? { backgroundColor: pressed ? colors.primaryPressed : colors.primary }
                    : {
                        borderWidth: 1.5,
                        borderColor: colors.primary,
                        backgroundColor: pressed ? colors.primarySoft : colors.surface,
                      },
                ]}
              >
                <AppText
                  variant="label"
                  color={main ? '#fff' : colors.primary}
                  style={{ fontWeight: '700' }}
                >
                  {b.label}
                </AppText>
                <Ionicons name={b.icon} size={18} color={main ? '#fff' : colors.primary} />
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

/** How many recent classes show before "Show more". */
const RECENT_STEP = 4;

/** Past sessions as a vertical list (4 at first, "Show more" for the rest). */
export function RecentClasses({
  lessons,
  title = 'Recent Classes',
  subtitle,
  hasMore,
  loadingMore,
  onLoadMore,
}: {
  lessons: Lesson[];
  title?: string;
  subtitle?: string;
  /** Older sessions exist on the server. */
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
}) {
  const { colors, spacing, radius, shadow } = useAppTheme();
  const [limit, setLimit] = useState(RECENT_STEP);
  if (!lessons.length) return null;
  const visible = lessons.slice(0, limit);
  const more = lessons.length > limit || (hasMore && !!onLoadMore);
  const showMore = () => {
    // Load older ones from the server when everything loaded is already shown.
    if (lessons.length <= limit + RECENT_STEP && hasMore) onLoadMore?.();
    setLimit((n) => n + RECENT_STEP * 2);
  };
  return (
    <View style={{ gap: spacing.sm }}>
      <Heading title={title} subtitle={subtitle} />
      <View style={{ gap: spacing.sm }}>
        {visible.map((l) => (
          <Pressable
            key={l.id}
            onPress={() => openLesson(l.id)}
            accessibilityRole="button"
            accessibilityLabel={`${l.title}, ${formatDate(l.date)}`}
            style={({ pressed }) => [
              styles.recent,
              {
                borderRadius: radius.lg,
                backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
                gap: spacing.md,
              },
              shadow.card,
            ]}
          >
            <Image
              source={lessonCover(l)}
              style={[styles.recentImg, { borderRadius: radius.md }]}
              contentFit="cover"
            />
            <View style={{ flex: 1, gap: 4 }}>
              <AppText variant="label" numberOfLines={1} style={{ fontSize: 16 }}>
                {l.title}
              </AppText>
              <AppText variant="caption" muted numberOfLines={1}>
                {formatDate(l.date, { weekday: 'short', year: undefined })} · {l.mentor.name}
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </Pressable>
        ))}
      </View>
      {more ? (
        <Pressable
          onPress={showMore}
          disabled={loadingMore}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.more,
            {
              borderColor: colors.outline,
              borderRadius: radius.md,
              backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
            },
          ]}
        >
          <AppText variant="label" color={colors.primary}>
            {loadingMore ? 'Loading…' : 'Show more'}
          </AppText>
          <Ionicons name="chevron-down" size={16} color={colors.primary} />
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
  hello: { gap: 4, paddingTop: 4 },
  appBar: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 60, zIndex: 2 },
  appBarMark: { width: 30, height: 30, marginRight: 4 },
  hero: { overflow: 'hidden' },
  heroPhoto: { height: 176, padding: 16 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#fff' },
  progressBox: { padding: 10, gap: 6 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  heroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    paddingHorizontal: 18,
  },
  recent: { flexDirection: 'row', alignItems: 'center', padding: 8 },
  recentImg: { width: 64, height: 64 },
  more: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    minHeight: 46,
  },
});
