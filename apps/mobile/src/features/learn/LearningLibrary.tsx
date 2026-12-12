import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText, EmptyState, TextField } from '@/components/ui';
import { useAppTheme } from '@/theme';

import { LEARNING_TOPICS } from './topics';

export function LearningLibrary() {
  const { colors, spacing } = useAppTheme();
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
      {topics.map((topic) => (
        <Pressable
          key={topic.id}
          accessibilityRole="button"
          accessibilityLabel={`Read ${topic.title} notes`}
          onPress={() => router.push({ pathname: '/learn/[id]', params: { id: topic.id } })}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            paddingVertical: spacing.md,
            paddingHorizontal: spacing.sm,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
            backgroundColor: pressed ? colors.primarySoft : 'transparent',
          })}
        >
          <View style={{ flex: 1, gap: spacing.xs }}>
            <AppText variant="label" style={{ fontSize: 16 }}>
              {topic.title}
            </AppText>
            <AppText variant="caption" muted>
              {topic.summary}
            </AppText>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.primary} />
        </Pressable>
      ))}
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
