import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { openWebLink } from '@/utils/web-links';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import {
  AppText,
  Avatar,
  Button,
  ErrorView,
  LoadingView,
  Screen,
  ScreenHeader,
} from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import { MediaViewer } from '@/features/gallery/MediaViewer';
import {
  VISIBILITY_META,
  projectPhotos,
  useDeleteProject,
  useProject,
} from '@/features/projects/projects.api';
import { fonts, useAppTheme } from '@/theme';
import type { GalleryItem } from '@/types/models';
import { formatDateTime, wasEdited } from '@/utils/format';

const FALLBACK = require('../../../assets/brand/robotics-pro.jpg');

/** One project: photos, details, links, and Edit / Delete for its owner. */
export default function ProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, spacing, radius } = useAppTheme();
  const me = useAuthStore((s) => s.user);
  const q = useProject(id);
  const remove = useDeleteProject();
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const [viewing, setViewing] = useState<GalleryItem | null>(null);

  if (q.isPending)
    return (
      <Screen>
        <LoadingView />
      </Screen>
    );
  if (q.isError)
    return (
      <Screen>
        <ScreenHeader back title="Project" />
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      </Screen>
    );

  const p = q.data;
  const isOwner = me?.id === p.userId;
  const photos = projectPhotos(p);
  const vis = VISIBILITY_META[p.visibility];

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width) setPage(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  const confirmDelete = () => {
    const run = () =>
      remove.mutate(p.id, {
        onSuccess: () => router.back(),
        onError: (e) => Alert.alert('Delete failed', e.message),
      });
    const message = 'This removes the project and its photos. It cannot be undone.';
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(`Delete "${p.title}"? ${message}`)) run();
      return;
    }
    Alert.alert(`Delete "${p.title}"?`, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: run },
    ]);
  };

  const open = (url: string) =>
    setViewing({
      id: url,
      url,
      mediaType: 'IMAGE',
      caption: p.title,
      userId: p.userId,
      createdAt: p.createdAt,
    });

  return (
    <Screen
      scroll
      style={{ gap: spacing.md }}
      onRefresh={() => void q.refetch()}
      refreshing={q.isRefetching}
    >
      <ScreenHeader back title="Project" />

      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={[styles.gallery, { borderRadius: radius.lg + 4 }]}
      >
        {photos.length ? (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onScroll}
            onScroll={Platform.OS === 'web' ? onScroll : undefined}
            scrollEventThrottle={64}
          >
            {photos.map((ph, i) => (
              <Pressable
                key={ph.url}
                onPress={() => open(ph.url)}
                accessibilityRole="imagebutton"
                accessibilityLabel={`Photo ${i + 1} of ${photos.length}`}
                style={{ width: width || 1, height: '100%' }}
              >
                <Image
                  source={{ uri: ph.url }}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                />
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <Image source={FALLBACK} style={StyleSheet.absoluteFill} contentFit="cover" />
        )}
        <View style={[styles.visPill, { backgroundColor: '#fff' }]}>
          <Ionicons name={vis.icon} size={13} color={colors.text} />
          <AppText variant="caption" style={{ fontWeight: '600' }}>
            {vis.label}
          </AppText>
        </View>
        {photos.length > 1 ? (
          <View style={styles.dots}>
            {photos.map((ph, i) => (
              <View
                key={ph.url}
                style={[styles.dot, { opacity: i === page ? 1 : 0.45, width: i === page ? 18 : 7 }]}
              />
            ))}
          </View>
        ) : null}
      </View>

      <View style={{ gap: 6 }}>
        <AppText
          style={{
            fontFamily: fonts.display,
            fontWeight: '700',
            fontSize: 26,
            lineHeight: 32,
            color: colors.text,
          }}
        >
          {p.title}
        </AppText>
        <Pressable
          onPress={() => router.push({ pathname: '/users/[id]', params: { id: p.user.id } })}
          accessibilityRole="button"
          style={[styles.row, { gap: spacing.sm }]}
        >
          <Avatar name={p.user.name} uri={p.user.avatarUrl} size={28} />
          <AppText variant="label">{p.user.name}</AppText>
        </Pressable>
        <View style={[styles.row, { gap: 6 }]}>
          <Ionicons name="time-outline" size={14} color={colors.textMuted} />
          <AppText variant="caption" muted>
            Uploaded {formatDateTime(p.createdAt)}
            {wasEdited(p.createdAt, p.updatedAt) ? ` · Edited ${formatDateTime(p.updatedAt!)}` : ''}
          </AppText>
        </View>
      </View>

      {isOwner ? (
        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={{ flex: 1 }}>
            <Button
              title="Edit"
              icon="create-outline"
              variant="outline"
              onPress={() => router.push({ pathname: '/projects/edit', params: { id: p.id } })}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              title="Delete"
              icon="trash-outline"
              variant="danger"
              loading={remove.isPending}
              onPress={confirmDelete}
            />
          </View>
        </View>
      ) : null}

      <AppText style={{ fontSize: 16, lineHeight: 24 }}>{p.description}</AppText>

      {p.techStack.length ? (
        <View style={{ gap: spacing.sm }}>
          <AppText variant="overline" muted>
            Tech used
          </AppText>
          <View style={[styles.row, { gap: 6, flexWrap: 'wrap' }]}>
            {p.techStack.map((t) => (
              <View key={t} style={[styles.tag, { backgroundColor: colors.primarySoft }]}>
                <AppText variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>
                  {t}
                </AppText>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {p.demoUrl || p.repoUrl ? (
        <View style={[styles.row, { gap: spacing.sm }]}>
          {p.demoUrl ? (
            <View style={{ flex: 1 }}>
              <Button
                title="Open demo"
                icon="open-outline"
                onPress={() => void openWebLink(p.demoUrl!)}
              />
            </View>
          ) : null}
          {p.repoUrl ? (
            <View style={{ flex: 1 }}>
              <Button
                title="View code"
                icon="logo-github"
                variant="outline"
                onPress={() => void openWebLink(p.repoUrl!)}
              />
            </View>
          ) : null}
        </View>
      ) : null}

      {photos.length > 1 ? (
        <View style={{ gap: spacing.sm }}>
          <AppText variant="overline" muted>
            All photos ({photos.length})
          </AppText>
          <View style={[styles.row, { gap: spacing.sm, flexWrap: 'wrap' }]}>
            {photos.map((ph) => (
              <Pressable
                key={ph.url}
                onPress={() => open(ph.url)}
                accessibilityRole="imagebutton"
                style={[styles.thumb, { borderRadius: radius.md }]}
              >
                <Image
                  source={{ uri: ph.url }}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                />
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      <MediaViewer item={viewing} onClose={() => setViewing(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  gallery: { height: 260, overflow: 'hidden', backgroundColor: '#EFEAF8' },
  visPill: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  dots: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 5,
  },
  dot: { height: 7, borderRadius: 4, backgroundColor: '#fff' },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  thumb: { width: 76, height: 76, overflow: 'hidden' },
});
