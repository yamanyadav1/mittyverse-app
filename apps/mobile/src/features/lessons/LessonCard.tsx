import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Chip } from '@/components/ui';
import { attendanceChip } from '@/features/attendance/attendance.ui';
import { surfaceCard, useAppTheme } from '@/theme';
import type { Lesson } from '@/types/models';
import { formatDate, toIsoDate } from '@/utils/format';

const MARK = require('../../../assets/brand/mark-white.png');

export const isToday = (iso: string) => iso.slice(0, 10) === toIsoDate(new Date());

const open = (id: string) => router.push({ pathname: '/lessons/[id]', params: { id } });

/** Purple cover with the Mittyverse mark, and a play button when the class has videos. */
function Cover({ lesson, height, small }: { lesson: Lesson; height: number; small?: boolean }) {
  const { colors, radius } = useAppTheme();
  const videos = lesson._count.videos;
  return (
    <View
      style={[
        styles.cover,
        { height, borderRadius: small ? radius.sm : radius.md, backgroundColor: colors.primary },
      ]}
    >
      <View style={[styles.glow, { backgroundColor: colors.accent }]} />
      <Image
        source={MARK}
        style={[styles.mark, small ? { width: 30, height: 24 } : { width: 120, height: 96 }]}
        contentFit="contain"
      />
      {videos > 0 ? (
        <View style={[styles.play, small ? styles.playSm : styles.playLg]}>
          <Ionicons name="play" size={small ? 14 : 30} color={colors.onPrimary} />
        </View>
      ) : null}
      {!small && videos > 0 ? (
        <View style={styles.badge}>
          <AppText variant="caption" color="#fff" style={{ fontWeight: '700' }}>
            {videos} video{videos > 1 ? 's' : ''}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

interface LessonCardProps {
  lesson: Lesson;
  /** Show the student's attendance chip ("Present ✓"). */
  showAttendance?: boolean;
}

/** Big "Today's Work" card: cover with play button, title, topic and date. */
export function LessonFeatureCard({ lesson, showAttendance }: LessonCardProps) {
  const { colors, spacing, radius } = useAppTheme();
  const chip = showAttendance ? attendanceChip(lesson.myAttendance) : null;
  return (
    <Pressable
      onPress={() => open(lesson.id)}
      accessibilityRole="button"
      accessibilityLabel={`${lesson.title}, ${formatDate(lesson.date)}`}
      style={({ pressed }) => [
        styles.feature,
        {
          ...surfaceCard,
          borderRadius: radius.lg,
          backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
          gap: spacing.sm,
        },
      ]}
    >
      <Cover lesson={lesson} height={180} />
      <View style={{ gap: 6, paddingHorizontal: 4, paddingBottom: 4 }}>
        <AppText variant="heading">{lesson.title}</AppText>
        <View style={[styles.row, { gap: spacing.md, flexWrap: 'wrap' }]}>
          {lesson.topics[0] ? (
            <View style={[styles.row, { gap: 4 }]}>
              <Ionicons name="flask-outline" size={15} color={colors.primary} />
              <AppText variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>
                {lesson.topics[0]}
              </AppText>
            </View>
          ) : null}
          <View style={[styles.row, { gap: 4 }]}>
            <Ionicons name="calendar-outline" size={15} color={colors.textMuted} />
            <AppText variant="caption" muted>
              {formatDate(lesson.date)}
            </AppText>
          </View>
          {chip ? <Chip {...chip} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

/** Compact row for "Previous Classes": thumbnail, title, date. */
export function LessonRow({ lesson, showAttendance }: LessonCardProps) {
  const { colors, spacing } = useAppTheme();
  const chip = showAttendance ? attendanceChip(lesson.myAttendance) : null;
  return (
    <Pressable
      onPress={() => open(lesson.id)}
      accessibilityRole="button"
      accessibilityLabel={`${lesson.title}, ${formatDate(lesson.date)}`}
      style={({ pressed }) => [
        styles.row,
        { gap: spacing.md, paddingVertical: 8, opacity: pressed ? 0.6 : 1 },
      ]}
    >
      <View style={{ width: 92 }}>
        <Cover lesson={lesson} height={64} small />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <AppText variant="label" numberOfLines={2}>
          {lesson.title}
        </AppText>
        <AppText variant="caption" muted>
          {formatDate(lesson.date)}
        </AppText>
        {chip ? <Chip {...chip} /> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  feature: { borderWidth: 1, padding: 8 },
  cover: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  glow: {
    position: 'absolute',
    width: '90%',
    aspectRatio: 1,
    borderRadius: 999,
    right: '-35%',
    top: '-60%',
    opacity: 0.45,
  },
  mark: { opacity: 0.22 },
  play: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderColor: '#fff',
  },
  playLg: { width: 64, height: 64, borderRadius: 32, borderWidth: 3 },
  playSm: { width: 28, height: 28, borderRadius: 14, borderWidth: 2 },
  badge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
});
