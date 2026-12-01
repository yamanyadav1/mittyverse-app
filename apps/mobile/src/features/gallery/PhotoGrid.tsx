import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useResponsive } from '@/hooks/useResponsive';
import { useAppTheme } from '@/theme';
import type { GalleryItem } from '@/types/models';
import { formatDateTime } from '@/utils/format';

interface PhotoGridProps {
  items: GalleryItem[];
  onPressItem?: (item: GalleryItem) => void;
  /** Override the column count (the Gallery tab uses 2 big columns on phones). */
  columns?: number;
  /** Show when each item was uploaded, on the photo. */
  showDates?: boolean;
}

/** Responsive square grid of photos and videos: 3 columns on phones, 4-5 on tablets. */
export function PhotoGrid({ items, onPressItem, columns, showDates }: PhotoGridProps) {
  const { radius, colors } = useAppTheme();
  const { galleryColumns, contentWidth } = useResponsive();
  const cols = columns ?? galleryColumns;
  const gap = columns ? 10 : 6;
  const size = Math.floor((contentWidth - 32 - gap * (cols - 1)) / cols);
  const box = { width: size, height: size, borderRadius: columns ? radius.md : radius.sm };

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
          {showDates ? (
            <View
              style={[
                styles.date,
                {
                  borderBottomLeftRadius: box.borderRadius,
                  borderBottomRightRadius: box.borderRadius,
                },
              ]}
            >
              <AppText
                variant="caption"
                color="#fff"
                numberOfLines={2}
                style={{ fontSize: size < 140 ? 10 : 11, lineHeight: size < 140 ? 13 : 15 }}
              >
                {/* Small tiles put the time on its own line. */}
                {size < 140
                  ? formatDateTime(item.createdAt).replace(', ', '\n')
                  : formatDateTime(item.createdAt)}
              </AppText>
            </View>
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  video: { alignItems: 'center', justifyContent: 'center' },
  date: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
});
