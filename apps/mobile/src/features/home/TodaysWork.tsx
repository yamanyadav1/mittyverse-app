import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, EmptyState } from '@/components/ui';
import { Heading, openLesson } from '@/features/home/HomeParts';
import { TaskChecklist } from '@/features/lessons/TaskChecklist';
import { lessonCover } from '@/features/lessons/lessonCover';
import { useResponsive } from '@/hooks/useResponsive';
import { useAppTheme } from '@/theme';
import type { Lesson } from '@/types/models';

/** Today's class: video thumbnail next to the task list (stacked on narrow phones). */
export function TodaysWork({ lesson }: { lesson: Lesson | null }) {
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
            <TaskChecklist tasks={lesson.tasks} compact={sideBySide} />
          ) : (
            <AppText muted>{lesson.summary}</AppText>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
});
