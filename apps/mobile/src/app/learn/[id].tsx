import { useLocalSearchParams } from 'expo-router';

import { EmptyState, Screen, ScreenHeader } from '@/components/ui';
import { TopicContent } from '@/features/learn/TopicContent';
import { learningTopicById } from '@/features/learn/topics';
import { useAppTheme } from '@/theme';

export default function TopicNotesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const topic = learningTopicById(id);
  const { spacing } = useAppTheme();
  return (
    <Screen
      scroll
      edges={['top', 'bottom', 'left', 'right']}
      style={{ maxWidth: 680, gap: spacing.lg }}
    >
      <ScreenHeader back title={topic?.title ?? 'Topic notes'} />
      {topic ? (
        <TopicContent topic={topic} />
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
