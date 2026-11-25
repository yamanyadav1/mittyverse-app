import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { useResponsive } from '@/hooks/useResponsive';
import { useAppTheme } from '@/theme';
import type { GalleryItem } from '@/types/models';

interface PhotoGridProps {
  items: GalleryItem[];
  onPressItem?: (item: GalleryItem) => void;
}

/** Responsive square grid of photos and videos: 3 columns on phones, 4-5 on tablets. */
export function PhotoGrid({ items, onPressItem }: PhotoGridProps) {
  const { radius, colors } = useAppTheme();
  const { galleryColumns, contentWidth } = useResponsive();
  const gap = 6;
  const size = (contentWidth - 32 - gap * (galleryColumns - 1)) / galleryColumns;
  const box = { width: size, height: size, borderRadius: radius.sm };

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
      {items.map((item) => (
        <Pressable
          key={item.id}
          onPress={() => onPressItem?.(item)}
          accessibilityRole="imagebutton"
          accessibilityLabel={item.caption ?? (item.mediaType === 'VIDEO' ? 'Video' : 'Photo')}
        >
          {item.mediaType === 'VIDEO' ? (
            <View style={[box, styles.video, { backgroundColor: colors.primaryDark }]}>
              <Ionicons name="play-circle" size={size * 0.35} color={colors.onPrimary} />
            </View>
          ) : (
            <Image source={{ uri: item.url }} style={box} contentFit="cover" transition={150} />
          )}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  video: { alignItems: 'center', justifyContent: 'center' },
});
