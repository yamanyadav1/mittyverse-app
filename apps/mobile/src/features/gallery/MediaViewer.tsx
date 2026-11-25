import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Avatar } from '@/components/ui';
import { useAppTheme } from '@/theme';
import type { GalleryItem } from '@/types/models';

function Player({ url }: { url: string }) {
  const player = useVideoPlayer(url, (p) => p.play());
  return (
    <VideoView
      player={player}
      style={styles.media}
      nativeControls
      fullscreenOptions={{ enable: true }}
    />
  );
}

/** Full-screen viewer for a gallery photo or video. Tap outside to close. */
export function MediaViewer({ item, onClose }: { item: GalleryItem | null; onClose: () => void }) {
  const { colors, spacing } = useAppTheme();
  return (
    <Modal visible={!!item} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
        {item ? (
          <View style={{ gap: spacing.md, width: '100%', maxWidth: 720 }}>
            {item.mediaType === 'VIDEO' ? (
              <Player url={item.url} />
            ) : (
              <Image source={{ uri: item.url }} style={styles.media} contentFit="contain" />
            )}
            {item.user ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <Avatar name={item.user.name} uri={item.user.avatarUrl} size={32} />
                <AppText color={colors.onPrimary} variant="label">
                  {item.user.name}
                </AppText>
              </View>
            ) : null}
            {item.caption ? <AppText color={colors.onPrimary}>{item.caption}</AppText> : null}
          </View>
        ) : null}
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,5,30,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  media: { width: '100%', aspectRatio: 1 },
});
