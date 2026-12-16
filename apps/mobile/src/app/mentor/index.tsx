import Ionicons from '@expo/vector-icons/Ionicons';
import { useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, ErrorView, LoadingView, Screen } from '@/components/ui';
import { useDailyAttendance } from '@/features/attendance/attendance.api';
import {
  AppBar,
  ClassHero,
  RecentClasses,
  openLesson,
  pickFeatured,
  useNow,
} from '@/features/home/HomeParts';
import { useLessons } from '@/features/lessons/lessons.api';
import { fonts, surfaceCard, useAppTheme } from '@/theme';
import { toIsoDate } from '@/utils/format';

type IconName = ComponentProps<typeof Ionicons>['name'];

const postWork = () => router.push('/lessons/new');
const markAttendance = () => router.push('/mentor/attendance');

/** Shown when nothing is posted for today yet: one big call to action. */
function PostWorkHero() {
  const { colors, spacing, radius } = useAppTheme();
  return (
    <Pressable
      onPress={postWork}
      accessibilityRole="button"
      accessibilityLabel="Post today's work"
      style={[styles.cta, { borderRadius: radius.lg + 4 }]}
    >
      <LinearGradient
        colors={[colors.primaryDark, colors.primary, '#7B4FC4']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.ctaIcon, { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
        <Ionicons name="play-circle-outline" size={30} color="#fff" />
      </View>
      <AppText variant="overline" color="rgba(255,255,255,0.8)">
        Today
      </AppText>
      <AppText
        color="#fff"
        style={{ fontFamily: fonts.display, fontWeight: '700', fontSize: 26, lineHeight: 30 }}
      >
        No class posted yet
      </AppText>
      <AppText color="rgba(255,255,255,0.85)">
        Post today&apos;s work, tasks and videos so students can follow along.
      </AppText>
      <View style={[styles.ctaBtn, { marginTop: spacing.sm }]}>
        <AppText variant="label" color={colors.primary} style={{ fontSize: 15 }}>
          Post Today&apos;s Work
        </AppText>
        <Ionicons name="add" size={18} color={colors.primary} />
      </View>
    </Pressable>
  );
}

function QuickAction({
  icon,
  label,
  href,
  onPress,
  accent,
}: {
  icon: IconName;
  label: string;
  hint?: string;
  href?: Href;
  onPress?: () => void;
  /** First tile gets the lavender icon (Stitch). */
  accent?: boolean;
}) {
  const { colors, radius } = useAppTheme();
  return (
    <Pressable
      onPress={onPress ?? (() => href && router.push(href))}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.action,
        {
          ...surfaceCard,
          borderRadius: radius.lg,
          backgroundColor: pressed ? colors.primarySoft : colors.surface,
        },
      ]}
    >
      <View style={[styles.actionIcon, { backgroundColor: accent ? '#EBDCFF' : '#EEEEEE' }]}>
        <Ionicons name={icon} size={22} color={accent ? colors.primary : colors.textMuted} />
      </View>
      <AppText variant="label" style={{ fontSize: 12, textAlign: 'center' }} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

export default function MentorHome() {
  const { colors, spacing } = useAppTheme();
  const qc = useQueryClient();
  const lessons = useLessons();
  const now = useNow();
  const attendance = useDailyAttendance(toIsoDate(new Date()));
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await qc.invalidateQueries();
    setRefreshing(false);
  };

  const all = lessons.data ?? [];
  const featured = pickFeatured(all, now);
  const recent = all.filter((l) => l.id !== featured?.id);
  const total = attendance.data?.length ?? 0;
  const marked = attendance.data?.filter((r) => r.status).length ?? 0;
  const present =
    attendance.data?.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length ?? 0;

  return (
    <Screen
      scroll
      onRefresh={onRefresh}
      refreshing={refreshing}
      style={{ gap: spacing.lg }}
      header={<AppBar title="Mentor Home" />}
    >
      <Button
        title="Verify pickup"
        variant="outline"
        icon="id-card-outline"
        onPress={() => router.push('/verify-pickup')}
      />
      <View style={[styles.row, { gap: spacing.sm }]}>
        <QuickAction
          icon="camera-outline"
          label="Post Work"
          accent
          hint="Today's class"
          onPress={postWork}
        />
        <QuickAction
          icon="calendar-outline"
          label="Attendance"
          hint={total ? `${marked}/${total} marked` : 'Today'}
          onPress={markAttendance}
        />
        <QuickAction
          icon="people-outline"
          label="Students"
          hint="Profiles"
          href="/mentor/students"
        />
        <QuickAction icon="clipboard-outline" label="Tasks" hint="Check proof" href="/tasks/all" />
      </View>

      {lessons.isPending ? (
        <LoadingView />
      ) : lessons.isError ? (
        <ErrorView error={lessons.error} onRetry={() => void lessons.refetch()} />
      ) : featured ? (
        <ClassHero
          lesson={featured}
          now={now}
          extra={
            <View style={[styles.row, { gap: 6 }]}>
              <Ionicons name="people-outline" size={15} color={colors.textMuted} />
              <AppText variant="caption" muted>
                {marked ? `${present}/${total} present` : `${total} students · attendance pending`}
                {featured.tasks.length ? ` · ${featured.tasks.length} tasks` : ''}
              </AppText>
            </View>
          }
          actions={[
            { label: 'Attendance', icon: 'checkbox-outline', onPress: markAttendance },
            { label: 'Open Class', icon: 'arrow-forward', onPress: () => openLesson(featured.id) },
          ]}
        />
      ) : (
        <PostWorkHero />
      )}

      <RecentClasses
        lessons={recent}
        hasMore={lessons.hasNextPage}
        loadingMore={lessons.isFetchingNextPage}
        onLoadMore={() => void lessons.fetchNextPage()}
        title="Recent Classes"
        subtitle="Sessions you've posted for your students"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  cta: { minHeight: 240, overflow: 'hidden', padding: 20, gap: 8, justifyContent: 'flex-end' },
  ctaIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 'auto',
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 11,
  },
  action: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: 2,
    borderWidth: 1,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filter: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chip: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8 },
  sub: { width: 170, borderWidth: 1, overflow: 'hidden' },
  subImg: { height: 120, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  empty: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, padding: 16 },
});
