import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  EmptyState,
  Screen,
  ScreenHeader,
  SectionHeader,
  TextField,
} from '@/components/ui';
import { useLessons } from '@/features/lessons/lessons.api';
import { VideoCard } from '@/features/videos/VideoCard';
import { useVideos } from '@/features/videos/videos.api';
import { useResponsive } from '@/hooks/useResponsive';
import { surfaceCard, useAppTheme } from '@/theme';
import { formatDate } from '@/utils/format';

/** Search sessions (title, topics, summary) and mentor videos. */
export default function SearchScreen() {
  const { colors, spacing, radius } = useAppTheme();
  const { contentWidth, isTablet } = useResponsive();
  const [text, setText] = useState('');
  const q = useDeferredValue(text.trim().toLowerCase());
  const lessons = useLessons();
  const videos = useVideos(60);

  const matches = (s?: string | null) => !!s && s.toLowerCase().includes(q);
  const sessionHits = q
    ? (lessons.data ?? []).filter(
        (l) => matches(l.title) || matches(l.summary) || l.topics.some(matches),
      )
    : [];
  const videoHits = q
    ? (videos.data ?? []).filter((v) => matches(v.title) || matches(v.topic))
    : [];
  const cols = isTablet ? 3 : 2;
  const cardWidth = Math.floor((contentWidth - spacing.md * 2 - spacing.md * (cols - 1)) / cols);

  return (
    <Screen scroll style={{ gap: spacing.lg }}>
      <ScreenHeader back title="Search" />
      <TextField
        icon="search-outline"
        placeholder="Search sessions, topics and videos"
        value={text}
        onChangeText={setText}
        autoFocus
        returnKeyType="search"
        autoCapitalize="none"
      />
      {!q ? (
        <AppText muted>Try a topic like “Arduino”, “sensors” or “3D printing”.</AppText>
      ) : sessionHits.length || videoHits.length ? (
        <>
          {sessionHits.length ? (
            <View style={{ gap: spacing.sm }}>
              <SectionHeader title={`Sessions (${sessionHits.length})`} />
              <View
                style={[
                  styles.list,
                  {
                    ...surfaceCard,
                    borderRadius: radius.lg,
                    paddingHorizontal: spacing.md,
                  },
                ]}
              >
                {sessionHits.map((l, i) => (
                  <Pressable
                    key={l.id}
                    onPress={() => router.push({ pathname: '/lessons/[id]', params: { id: l.id } })}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.row,
                      { gap: spacing.md, opacity: pressed ? 0.6 : 1 },
                      i > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                    ]}
                  >
                    <Ionicons name="book-outline" size={20} color={colors.primary} />
                    <View style={{ flex: 1 }}>
                      <AppText variant="label">{l.title}</AppText>
                      <AppText variant="caption" muted numberOfLines={1}>
                        {formatDate(l.date)}
                        {l.topics.length ? ` · ${l.topics.join(', ')}` : ''}
                      </AppText>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
          {videoHits.length ? (
            <View style={{ gap: spacing.sm }}>
              <SectionHeader title={`Videos (${videoHits.length})`} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
                {videoHits.map((v) => (
                  <VideoCard key={v.id} video={v} width={cardWidth} />
                ))}
              </View>
            </View>
          ) : null}
        </>
      ) : (
        <EmptyState
          icon="search-outline"
          title="No results"
          message={`Nothing matches “${text.trim()}”. Try another word.`}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 60 },
});
