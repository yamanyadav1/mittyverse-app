import * as Linking from 'expo-linking';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui';
import { HIT_TARGET, useAppTheme } from '@/theme';

import type { LearningTopic } from './topics';

/** Shared text-only notes for the library and class information. */
export function TopicContent({ topic }: { topic: LearningTopic }) {
  const { colors, spacing } = useAppTheme();
  return (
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
  );
}
