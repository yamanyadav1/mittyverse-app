import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';

import { Pressable, StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/theme';
import type { Crop } from './PhotoCropper';

export function Portrait({
  photo,
  label,
  onPick,
  crop,
}: {
  photo?: string | null;
  label: string;
  onPick?: () => void;
  crop?: Crop;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole={onPick ? 'button' : 'image'}
      accessibilityLabel={(onPick ? 'Choose photo for ' : '') + label}
      disabled={!onPick}
      onPress={onPick}
      style={[styles.portrait, { backgroundColor: colors.primarySoft }]}
    >
      {photo ? (
        <Image
          source={{ uri: photo }}
          style={
            crop
              ? {
                  position: 'absolute',
                  width: 90 / crop.width,
                  height: 120 / crop.height,
                  left: (-crop.x * 90) / crop.width,
                  top: (-crop.y * 120) / crop.height,
                }
              : StyleSheet.absoluteFill
          }
          contentFit="cover"
          cachePolicy="none"
        />
      ) : (
        <Ionicons name="person-outline" size={36} color={colors.primary} />
      )}
      {onPick ? (
        <View style={[styles.edit, { backgroundColor: colors.primary }]}>
          <Ionicons name={photo ? 'pencil' : 'add'} size={16} color="white" />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  portrait: {
    height: 120,
    width: 90,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  edit: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderTopLeftRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
