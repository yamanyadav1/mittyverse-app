import { useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { StyleSheet, View } from 'react-native';

import { AppText, Screen, ScreenHeader } from '@/components/ui';
import { useAppTheme } from '@/theme';
import { isWebLink } from '@/utils/web-links';

/** Full-width player for videos uploaded to Mittyverse. */
export default function VideoPlayerScreen() {
  const { url, title } = useLocalSearchParams<{ id: string; url: string; title?: string }>();
  const { spacing } = useAppTheme();
  const source = isWebLink(url) ? url : null;
  const player = useVideoPlayer(source, (p) => p.play());

  return (
    <Screen style={{ gap: spacing.lg }}>
      <ScreenHeader back title={title ?? 'Video'} />
      {source ? (
        <View style={styles.frame}>
          <VideoView
            player={player}
            style={StyleSheet.absoluteFill}
            nativeControls
            fullscreenOptions={{ enable: true }}
          />
        </View>
      ) : (
        <AppText muted>This video is no longer available.</AppText>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
});
