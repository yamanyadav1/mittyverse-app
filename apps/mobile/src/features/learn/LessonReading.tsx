import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/theme';
import type { Lesson } from '@/types/models';

import { topicImage, topicsForLesson } from './lessonTopics';
import { TopicContent } from './TopicContent';
import type { LearningTopic } from './topics';

function ReadingCard({ topic }: { topic: LearningTopic }) {
  const { colors, spacing, radius } = useAppTheme();
  const [open, setOpen] = useState(false);
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.lg,
        backgroundColor: colors.surface,
        overflow: 'hidden',
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Read ${topic.title} class notes`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((value) => !value)}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          padding: spacing.sm,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <Image
          source={topicImage(topic.id)}
          style={{ width: 64, height: 64, borderRadius: radius.sm }}
          contentFit="cover"
        />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <AppText variant="label">{topic.title}</AppText>
          <AppText variant="caption" muted>
            Reading notes
          </AppText>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.primary} />
      </Pressable>
      {open ? (
        <View style={{ padding: spacing.md, gap: spacing.lg }}>
          <TopicContent topic={topic} />
        </View>
      ) : null}
    </View>
  );
}

export function LessonReading({ lesson }: { lesson: Lesson }) {
  const { spacing } = useAppTheme();
  const topics = topicsForLesson(lesson);
  if (!topics.length) return null;
  return (
    <View style={{ gap: spacing.sm }}>
      <AppText variant="heading" accessibilityRole="header">
        Related reading
      </AppText>
      {topics.map((topic) => (
        <ReadingCard key={topic.id} topic={topic} />
      ))}
    </View>
  );
}
