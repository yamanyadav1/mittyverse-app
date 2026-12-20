import Ionicons from '@expo/vector-icons/Ionicons';
import { isWebLink, openWebLink } from '@/utils/web-links';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/theme';
import type { Video } from '@/types/models';

import { isExternalVideo } from './videos.api';

function InlinePlayer({ url }: { url: string }) {
  const player = useVideoPlayer(isWebLink(url) ? url : null, (p) => p.play());
  return (
    <VideoView
      player={player}
      style={styles.player}
      nativeControls
      fullscreenOptions={{ enable: true }}
    />
  );
}

/** Tap once to play. Uploaded videos play inline, links open in YouTube / browser. */
export function VideoItem({ video }: { video: Video }) {
  const { colors, radius, spacing } = useAppTheme();
  const [playing, setPlaying] = useState(false);
  const external = isExternalVideo(video.url);

  const onPress = () => (external ? void openWebLink(video.url) : setPlaying(true));

  return (
    <View style={{ gap: spacing.sm }}>
      {playing ? (
        <InlinePlayer url={video.url} />
      ) : (
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={`Play ${video.title}`}
          style={[styles.poster, { backgroundColor: colors.primaryDark, borderRadius: radius.lg }]}
        >
          <View style={[styles.play, { backgroundColor: colors.surface }]}>
            <Ionicons name={external ? 'logo-youtube' : 'play'} size={30} color={colors.primary} />
          </View>
        </Pressable>
      )}
      <AppText variant="label">{video.title}</AppText>
      {video.description ? <AppText muted>{video.description}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  poster: { aspectRatio: 16 / 9, alignItems: 'center', justifyContent: 'center' },
  play: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  player: { width: '100%', aspectRatio: 16 / 9, borderRadius: 16, overflow: 'hidden' },
});
