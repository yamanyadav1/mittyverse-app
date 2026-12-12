import { useLocalSearchParams } from 'expo-router';
import * as Linking from 'expo-linking';
import { Pressable, View } from 'react-native';

import { AppText, EmptyState, Screen, ScreenHeader } from '@/components/ui';
import { learningTopicById } from '@/features/learn/topics';
import { HIT_TARGET, useAppTheme } from '@/theme';

export default function TopicNotesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const topic = learningTopicById(id);
  const { colors, spacing } = useAppTheme();

  return (
    <Screen
      scroll
      edges={['top', 'bottom', 'left', 'right']}
      style={{ maxWidth: 680, gap: spacing.lg }}
    >
      <ScreenHeader back title={topic?.title ?? 'Topic notes'} />
      {topic ? (
        <>
          <AppText muted>{topic.summary}</AppText>
          {topic.sections.map((section) => (
            <View key={section.title} style={{ gap: spacing.sm }}>
              <AppText variant="heading" accessibilityRole="header">
                {section.title}
              </AppText>
              <AppText style={{ lineHeight: 26 }}>{section.text}</AppText>
            </View>
          ))}
          <View
            style={{
              gap: spacing.sm,
              borderTopWidth: 1,
              borderTopColor: colors.border,
              paddingTop: spacing.md,
            }}
          >
            <AppText variant="label">Reference</AppText>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`Open ${topic.source.title}`}
              onPress={() => void Linking.openURL(topic.source.url)}
              style={{ minHeight: HIT_TARGET, justifyContent: 'center' }}
            >
              <AppText color={colors.primary}>{topic.source.title}</AppText>
            </Pressable>
          </View>
        </>
      ) : (
        <EmptyState
          icon="book-outline"
          title="Topic not found"
          message="Go back and choose a topic from Home."
        />
      )}
    </Screen>
  );
}
