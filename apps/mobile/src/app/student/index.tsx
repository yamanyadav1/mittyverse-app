import Ionicons from '@expo/vector-icons/Ionicons';
import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  EmptyState,
  ErrorView,
  LoadingView,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import { useMyFees } from '@/features/fees/fees.api';
import { LessonRow, isToday } from '@/features/lessons/LessonCard';
import { TaskChecklist } from '@/features/lessons/TaskChecklist';
import { useLessons } from '@/features/lessons/lessons.api';
import { VideoCard } from '@/features/videos/VideoCard';
import { useVideos } from '@/features/videos/videos.api';
import { useResponsive } from '@/hooks/useResponsive';
import { fonts, useAppTheme } from '@/theme';
import type { Lesson } from '@/types/models';
import { firstName, formatMoney, greeting } from '@/utils/format';

const HERO = require('../../../assets/brand/robotics-pro.jpg');
const MARK = require('../../../assets/brand/mark-white.png');

function Header() {
  const { colors, spacing } = useAppTheme();
  const user = useAuthStore((s) => s.user);
  return (
    <View style={[styles.row, { gap: spacing.md }]}>
      <Pressable
        onPress={() => router.push('/student/profile')}
        accessibilityRole="button"
        accessibilityLabel="My profile"
      >
        <Avatar name={user?.name} uri={user?.avatarUrl} size={48} />
      </Pressable>
      <View style={{ flex: 1 }}>
        <AppText variant="heading" numberOfLines={1}>
          {greeting()}, {firstName(user?.name)} 👋
        </AppText>
        <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
          Student · {user?.batch?.name ?? 'Mittyverse Makerspace'}
        </AppText>
      </View>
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

/** Editorial photo banner with the brand line. */
function HeroBanner() {
  const { radius } = useAppTheme();
  return (
    <View style={[styles.hero, { borderRadius: radius.lg }]}>
      <Image source={HERO} style={StyleSheet.absoluteFill} contentFit="cover" />
      <LinearGradient
        colors={['rgba(24,10,48,0.88)', 'rgba(24,10,48,0.45)', 'rgba(24,10,48,0.05)']}
        locations={[0, 0.55, 1]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
      <Image source={MARK} style={styles.heroMark} contentFit="contain" />
      <View style={styles.heroText}>
        <AppText
          color="#fff"
          style={{ fontFamily: fonts.display, fontWeight: '700', fontSize: 30, lineHeight: 33 }}
        >
          {'Explore.\nBuild.\nCreate.'}
        </AppText>
        <AppText color="rgba(255,255,255,0.9)" variant="caption" style={{ marginTop: 6 }}>
          Real learning through real projects.
        </AppText>
      </View>
    </View>
  );
}

/** Today's checklist from the newest class posted today. */
function TodaysWork({ lessons }: { lessons: Lesson[] }) {
  const { colors, spacing, radius } = useAppTheme();
  const today = lessons.find((l) => isToday(l.date));
  const open = (id: string) => router.push({ pathname: '/lessons/[id]', params: { id } });

  return (
    <View style={{ gap: spacing.sm }}>
      <SectionHeader
        title="Today's Work"
        actionLabel={today ? 'View All' : undefined}
        onAction={today ? () => open(today.id) : undefined}
      />
      {today ? (
        <View
          style={[
            styles.card,
            { borderColor: colors.border, borderRadius: radius.lg, padding: spacing.md },
          ]}
        >
          <Pressable onPress={() => open(today.id)} accessibilityRole="button">
            <AppText variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>
              {today.topics[0] ?? 'Class'} · {today._count.videos} video
              {today._count.videos === 1 ? '' : 's'}
            </AppText>
            <AppText variant="label" style={{ fontSize: 16, marginTop: 2 }}>
              {today.title}
            </AppText>
          </Pressable>
          {today.tasks.length ? (
            <View style={{ marginTop: spacing.sm }}>
              <TaskChecklist lessonId={today.id} tasks={today.tasks} mode="student" />
            </View>
          ) : (
            <AppText muted style={{ marginTop: spacing.xs }}>
              {today.summary}
            </AppText>
          )}
        </View>
      ) : (
        <EmptyState
          icon="sunny-outline"
          title="Nothing posted yet"
          message="Your mentor will share today's work after class."
        />
      )}
    </View>
  );
}

function MentorVideos() {
  const { spacing } = useAppTheme();
  const { contentWidth } = useResponsive();
  const videos = useVideos(10);
  if (!videos.data?.length) return null;
  const cardWidth = Math.min(260, Math.round(contentWidth * 0.62));
  return (
    <View style={{ gap: spacing.sm }}>
      <SectionHeader
        title="Mentor Videos"
        actionLabel="View All"
        onAction={() => router.push('/videos/all')}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.md, paddingRight: spacing.md }}
        style={{ marginRight: -spacing.md }}
      >
        {videos.data.map((v) => (
          <VideoCard key={v.id} video={v} width={cardWidth} />
        ))}
      </ScrollView>
    </View>
  );
}

export default function StudentHome() {
  const { spacing } = useAppTheme();
  const qc = useQueryClient();
  const lessons = useLessons();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await qc.invalidateQueries();
    setRefreshing(false);
  };

  const earlier = lessons.data?.filter((l) => !isToday(l.date)).slice(0, 4) ?? [];

  return (
    <Screen scroll onRefresh={onRefresh} refreshing={refreshing} style={{ gap: spacing.lg }}>
      <Header />
      <FeesDue />
      <HeroBanner />
      {lessons.isPending ? (
        <LoadingView />
      ) : lessons.isError ? (
        <ErrorView error={lessons.error} onRetry={() => void lessons.refetch()} />
      ) : (
        <TodaysWork lessons={lessons.data} />
      )}
      <MentorVideos />
      {earlier.length ? (
        <View style={{ gap: spacing.xs }}>
          <SectionHeader title="Previous Classes" />
          {earlier.map((l) => (
            <LessonRow key={l.id} lesson={l} showAttendance />
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  card: { borderWidth: 1 },
  hero: { height: 190, overflow: 'hidden', justifyContent: 'flex-end' },
  heroMark: { position: 'absolute', top: 14, left: 16, width: 34, height: 28 },
  heroText: { padding: 18 },
});
