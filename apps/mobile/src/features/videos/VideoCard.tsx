import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { openWebLink } from '@/utils/web-links';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/theme';
import type { Video } from '@/types/models';

import { isExternalVideo, videoThumbnail } from './videos.api';

const MARK = require('../../../assets/brand/mark-white.png');

/** Opens a video: YouTube/Drive links in their app, uploads in the in-app player. */
export function openVideo(video: Video) {
  if (isExternalVideo(video.url)) return void openWebLink(video.url);
  router.push({
    pathname: '/videos/[id]',
    params: { id: video.id, url: video.url, title: video.title },
  });
}

/** Poster card used in "Mentor Videos": thumbnail with play button, title, mentor. */
export function VideoCard({ video, width }: { video: Video; width?: number }) {
  const { colors, radius } = useAppTheme();
  const thumb = videoThumbnail(video);
  return (
    <Pressable
      onPress={() => openVideo(video)}
      accessibilityRole="button"
      accessibilityLabel={`Play ${video.title}`}
      style={({ pressed }) => [{ width, gap: 8, opacity: pressed ? 0.75 : 1 }]}
    >
      <View style={[styles.poster, { borderRadius: radius.md, backgroundColor: colors.primary }]}>
        {thumb ? (
          <Image source={{ uri: thumb }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <Image source={MARK} style={styles.mark} contentFit="contain" />
        )}
        <View style={styles.scrim} />
        <View style={styles.play}>
          <Ionicons name="play" size={20} color="#fff" style={{ marginLeft: 2 }} />
        </View>
        {isExternalVideo(video.url) ? (
          <View style={styles.badge}>
            <Ionicons name="logo-youtube" size={12} color="#fff" />
          </View>
        ) : null}
      </View>
      <View style={{ gap: 2 }}>
        <AppText variant="label" numberOfLines={2}>
          {video.title}
        </AppText>
        {video.mentor ? (
          <AppText variant="caption" muted numberOfLines={1}>
            By {video.mentor.name}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  poster: {
    aspectRatio: 16 / 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: { width: '45%', height: '45%', opacity: 0.25 },
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.18)',
  },
  play: {
    position: 'absolute',
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
});
