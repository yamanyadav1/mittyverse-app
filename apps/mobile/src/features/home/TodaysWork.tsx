import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { openLesson } from '@/features/home/HomeParts';
import { TaskChecklist } from '@/features/lessons/TaskChecklist';
import { lessonCover } from '@/features/lessons/lessonCover';
import { useAppTheme } from '@/theme';
import type { Lesson } from '@/types/models';

/** Today's class: a video banner, then each task as a card with its status. */
export function TodaysWork({ lesson }: { lesson: Lesson | null }) {
  const { colors, spacing, radius, shadow } = useAppTheme();
  if (!lesson) return <AppText muted>No work posted today.</AppText>;
  return (
    <View style={{ gap: spacing.sm }}>
      <Pressable
        onPress={() => openLesson(lesson.id)}
        accessibilityRole="button"
        accessibilityLabel={`Open ${lesson.title}`}
        style={[styles.workThumb, { borderRadius: radius.lg }, shadow.card]}
      >
        <Image source={lessonCover(lesson)} style={StyleSheet.absoluteFill} contentFit="cover" />
        <View style={styles.scrim} />
        <View style={styles.bigPlay}>
          <Ionicons name="play" size={26} color="#fff" style={{ marginLeft: 3 }} />
        </View>
        <View style={styles.countBadge}>
          <AppText variant="caption" color="#fff" style={{ fontWeight: '700' }}>
            {lesson._count.videos} video{lesson._count.videos === 1 ? '' : 's'}
          </AppText>
        </View>
      </Pressable>
      {lesson.tasks.length ? (
        <TaskChecklist tasks={lesson.tasks} cards />
      ) : (
        <View
          style={[
            styles.summary,
            { borderRadius: radius.lg, backgroundColor: colors.surface, padding: spacing.md },
            shadow.card,
          ]}
        >
          <AppText muted>{lesson.summary}</AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  workThumb: {
    height: 160,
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
  summary: {},
});
