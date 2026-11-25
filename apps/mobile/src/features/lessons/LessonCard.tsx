import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText, Card, Chip } from '@/components/ui';
import { attendanceChip } from '@/features/attendance/attendance.ui';
import { useAppTheme } from '@/theme';
import type { Lesson } from '@/types/models';
import { formatDate, toIsoDate } from '@/utils/format';

interface LessonCardProps {
  lesson: Lesson;
  index: number;
  /** Show the student's attendance chip ("Present ✓"). */
  showAttendance?: boolean;
}

export const isToday = (iso: string) => iso.slice(0, 10) === toIsoDate(new Date());

/** Course-module style card: "Day N ✓", bold title, status chips. One tap opens details. */
export function LessonCard({ lesson, index, showAttendance }: LessonCardProps) {
  const { colors, spacing } = useAppTheme();
  const today = isToday(lesson.date);
  const chip = showAttendance ? attendanceChip(lesson.myAttendance) : null;

  return (
    <Card
      highlight={today}
      onPress={() => router.push({ pathname: '/lessons/[id]', params: { id: lesson.id } })}
      accessibilityLabel={`${lesson.title}, ${formatDate(lesson.date)}`}
      style={{ gap: spacing.sm }}
    >
      <View style={styles.row}>
        <AppText variant="caption" muted style={{ flex: 1 }}>
          {today ? 'Today' : `Class ${index}`} · {formatDate(lesson.date, { weekday: 'short' })}
        </AppText>
        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
      </View>
      <AppText variant="heading">{lesson.title}</AppText>
      <AppText muted numberOfLines={2}>
        {lesson.summary}
      </AppText>
      <View style={[styles.row, { gap: spacing.sm, flexWrap: 'wrap' }]}>
        {lesson._count.videos > 0 ? (
          <Chip
            icon="play-circle"
            tone="primary"
            label={`${lesson._count.videos} video${lesson._count.videos > 1 ? 's' : ''}`}
          />
        ) : null}
        {chip ? <Chip {...chip} /> : null}
        {lesson.topics.slice(0, 2).map((t) => (
          <Chip key={t} label={t} />
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center' } });
