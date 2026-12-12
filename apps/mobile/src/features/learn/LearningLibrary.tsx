import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText, Button, EmptyState, TextField } from '@/components/ui';
import { useResponsive } from '@/hooks/useResponsive';
import { surfaceCard, useAppTheme } from '@/theme';

import { topicImage } from './lessonTopics';
import { LEARNING_TOPICS } from './topics';

export function LearningLibrary() {
  const { colors, spacing, radius } = useAppTheme();
  const { isTablet, width } = useResponsive();
  const columns = isTablet ? 3 : width < 350 ? 1 : 2;
  const [expanded, setExpanded] = useState(false);
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const topics = LEARNING_TOPICS.filter((topic) =>
    `${topic.title} ${topic.summary}`.toLowerCase().includes(query),
  );

  return (
    <View style={{ gap: spacing.md }}>
      <AppText variant="title" accessibilityRole="header">
        Explore topics
      </AppText>
      <TextField
        icon="search-outline"
        placeholder="Search Arduino, drones, FTC…"
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        {(query || expanded ? topics : topics.slice(0, 4)).map((topic) => (
          <Pressable
            key={topic.id}
            accessibilityRole="button"
            accessibilityLabel={`Read ${topic.title} notes`}
            onPress={() => router.push({ pathname: '/learn/[id]', params: { id: topic.id } })}
            style={({ pressed }) => ({
              ...surfaceCard,
              width: columns === 1 ? '100%' : columns === 2 ? '47%' : '31%',
              borderRadius: radius.lg,
              overflow: 'hidden',
              opacity: pressed ? 0.75 : 1,
              backgroundColor: colors.surface,
            })}
          >
            <Image
              source={topicImage(topic.id)}
              contentFit="cover"
              style={{ width: '100%', aspectRatio: 1.5 }}
            />
            <View style={{ padding: spacing.sm + 4, flex: 1, gap: spacing.xs }}>
              <AppText variant="label" style={{ fontSize: 16 }}>
                {topic.title}
              </AppText>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.xs,
                  marginTop: 'auto',
                  paddingTop: spacing.xs,
                }}
              >
                <Ionicons name="book-outline" size={14} color={colors.primary} />
                <AppText variant="caption" color={colors.primary}>
                  Read notes
                </AppText>
              </View>
            </View>
          </Pressable>
        ))}
      </View>
      {!query && topics.length > 4 ? (
        <Button
          title={expanded ? 'Show less' : 'Show more'}
          icon={expanded ? 'chevron-up' : 'chevron-down'}
          variant="outline"
          onPress={() => setExpanded((value) => !value)}
        />
      ) : null}
      {!topics.length ? (
        <EmptyState
          icon="search-outline"
          title="No topics found"
          message="Try another topic name."
        />
      ) : null}
    </View>
  );
}
